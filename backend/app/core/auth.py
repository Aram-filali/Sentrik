from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
import uuid

from app.core.database import SessionLocal
from app.models.user import User

# Configuration
SECRET_KEY = "YOUR_SECRET_KEY_CHANGE_THIS_IN_PRODUCTION"  # À mettre dans .env
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 jours

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ✅ Security schemes
security = HTTPBearer()  # Obligatoire (lève une erreur si pas de token)
security_optional = HTTPBearer(auto_error=False)  # ✅ Optionnel (retourne None si pas de token)


def get_db():
    """Dependency pour obtenir la session DB"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Vérifie si le mot de passe correspond au hash"""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash le mot de passe"""
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Crée un JWT token"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str) -> dict:
    """Décode un JWT token"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token invalide ou expiré",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    """
    Dependency pour obtenir l'utilisateur actuel depuis le token JWT (OBLIGATOIRE)
    Lève une exception si pas de token ou token invalide
    À utiliser dans vos endpoints protégés: user: User = Depends(get_current_user)
    """
    token = credentials.credentials
    
    try:
        payload = decode_access_token(token)
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token invalide",
            )
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token invalide ou expiré",
        )
    
    # Récupérer l'utilisateur depuis la DB
    user = db.query(User).filter(User.id == uuid.UUID(user_id)).first()
    
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Utilisateur non trouvé",
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Compte désactivé",
        )
    
    return user


async def get_current_active_user(
    current_user: User = Depends(get_current_user)
) -> User:
    """
    Vérifier que l'utilisateur est actif (OBLIGATOIRE)
    Alias de get_current_user pour compatibilité
    """
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Compte désactivé"
        )
    
    return current_user


# ✅ NOUVELLE FONCTION : Authentification OPTIONNELLE
async def get_current_user_optional(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_optional),
    db: Session = Depends(get_db)
) -> Optional[User]:
    """
    Dependency pour obtenir l'utilisateur actuel (OPTIONNEL)
    Retourne None si pas de token ou token invalide
    À utiliser pour les endpoints freemium: user: Optional[User] = Depends(get_current_user_optional)
    
    Usage:
    - Si user is None -> Mode anonyme
    - Si user is not None -> Utilisateur connecté
    """
    # Pas de credentials = pas de token = mode anonyme
    if credentials is None:
        return None
    
    token = credentials.credentials
    
    # Token présent mais vide
    if not token:
        return None
    
    try:
        # Décoder le token
        payload = decode_access_token(token)
        user_id: str = payload.get("sub")
        
        if user_id is None:
            return None
        
        # Récupérer l'utilisateur
        user = db.query(User).filter(User.id == uuid.UUID(user_id)).first()
        
        if user is None:
            return None
        
        # Vérifier si actif
        if not user.is_active:
            return None
        
        return user
        
    except (JWTError, ValueError):
        # Token invalide ou expiré = mode anonyme (pas d'erreur)
        return None
    except Exception:
        # Toute autre erreur = mode anonyme
        return None


def authenticate_user(db: Session, email: str, password: str) -> Optional[User]:
    """Authentifie un utilisateur avec email/password"""
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user


# ✅ HELPER : Vérifier si l'utilisateur est premium
def is_premium_user(user: Optional[User]) -> bool:
    """Vérifie si l'utilisateur a un abonnement premium actif"""
    if user is None:
        return False
    # À adapter selon votre modèle User
    return getattr(user, 'is_premium', False) or getattr(user, 'subscription_tier', 'free') == 'premium'


# ✅ HELPER : Compter les analyses d'un utilisateur ce mois-ci
def get_monthly_analysis_count(db: Session, user: User) -> int:
    """Retourne le nombre d'analyses effectuées ce mois-ci par l'utilisateur"""
    from app.models import Analysis
    from sqlalchemy import func, extract
    
    current_month = datetime.utcnow().month
    current_year = datetime.utcnow().year
    
    count = db.query(func.count(Analysis.id)).filter(
        Analysis.user_id == user.id,
        extract('month', Analysis.created_at) == current_month,
        extract('year', Analysis.created_at) == current_year
    ).scalar()
    
    return count or 0


# ✅ HELPER : Vérifier les limites freemium
def check_analysis_limit(db: Session, user: Optional[User]) -> dict:
    """
    Vérifie si l'utilisateur peut faire une nouvelle analyse
    Retourne: {"allowed": bool, "reason": str, "limit": int, "used": int}
    """
    # Anonyme : 1 analyse par session (géré côté frontend)
    if user is None:
        return {
            "allowed": True,
            "reason": "anonymous",
            "limit": 1,
            "used": 0,
            "message": "Mode anonyme : 1 analyse disponible"
        }
    
    # Premium : illimité
    if is_premium_user(user):
        return {
            "allowed": True,
            "reason": "premium",
            "limit": -1,  # -1 = illimité
            "used": 0,
            "message": "Compte Premium : analyses illimitées"
        }
    
    # Free : 5 analyses/mois
    monthly_count = get_monthly_analysis_count(db, user)
    free_limit = 5
    
    if monthly_count >= free_limit:
        return {
            "allowed": False,
            "reason": "limit_reached",
            "limit": free_limit,
            "used": monthly_count,
            "message": f"Limite atteinte : {monthly_count}/{free_limit} analyses ce mois-ci"
        }
    
    return {
        "allowed": True,
        "reason": "free",
        "limit": free_limit,
        "used": monthly_count,
        "message": f"Compte gratuit : {monthly_count}/{free_limit} analyses ce mois-ci"
    }