from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr, validator
from datetime import timedelta
import logging

from app.core.database import SessionLocal
from app.models.user import User
from app.core.auth import (
    get_password_hash,
    authenticate_user,
    create_access_token,
    get_current_user,
    ACCESS_TOKEN_EXPIRE_MINUTES
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["authentication"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ========== SCHEMAS ==========

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    company_name: str
    full_name: str | None = None
    
    @validator('password')
    def password_strength(cls, v):
        if len(v) < 6:
            raise ValueError('Le mot de passe doit contenir au moins 6 caractères')
        return v
    
    @validator('company_name')
    def company_name_not_empty(cls, v):
        if not v or v.strip() == "":
            raise ValueError('Le nom de l\'entreprise est requis')
        return v.strip()


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: str
    email: str
    company_name: str | None
    full_name: str | None
    created_at: str
    
    class Config:
        from_attributes = True


class TokenWithUser(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse  # ✅ Ajout du user dans la réponse


# ========== ROUTES ==========

@router.post("/register", response_model=TokenWithUser, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserRegister, db: Session = Depends(get_db)):
    """
    Créer un nouveau compte utilisateur
    """
    try:
        logger.info(f"📝 Tentative d'inscription: {user_data.email}")
        
        # Vérifier si l'email existe déjà
        existing_user = db.query(User).filter(User.email == user_data.email).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cet email est déjà utilisé"
            )
        
        # Créer le nouvel utilisateur
        new_user = User(
            email=user_data.email,
            hashed_password=get_password_hash(user_data.password),
            company_name=user_data.company_name,
            full_name=user_data.full_name,
            is_active=True
        )
        
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        
        logger.info(f"✅ Utilisateur créé: {new_user.email} (ID: {new_user.id})")
        
        # Créer le token JWT
        access_token = create_access_token(
            data={"sub": str(new_user.id)},
            expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        )
        
        # ✅ Retourner le token ET l'objet user
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": str(new_user.id),
                "email": new_user.email,
                "company_name": new_user.company_name,
                "full_name": new_user.full_name,
                "created_at": new_user.created_at.isoformat()
            }
        }
    
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Erreur inscription: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de l'inscription: {str(e)}"
        )


@router.post("/login", response_model=TokenWithUser)
async def login(credentials: UserLogin, db: Session = Depends(get_db)):
    """
    Se connecter avec email/password
    """
    try:
        logger.info(f"🔐 Tentative de connexion: {credentials.email}")
        
        # Authentifier l'utilisateur
        user = authenticate_user(db, credentials.email, credentials.password)
        
        if not user:
            logger.warning(f"❌ Échec connexion: {credentials.email}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email ou mot de passe incorrect",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Compte désactivé"
            )
        
        # Créer le token JWT
        access_token = create_access_token(
            data={"sub": str(user.id)},
            expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        )
        
        logger.info(f"✅ Connexion réussie: {user.email}")
        
        # ✅ Retourner le token ET l'objet user
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": str(user.id),
                "email": user.email,
                "company_name": user.company_name,
                "full_name": user.full_name,
                "created_at": user.created_at.isoformat()
            }
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Erreur connexion: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la connexion: {str(e)}"
        )


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    """
    Récupérer les informations de l'utilisateur connecté
    """
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "company_name": current_user.company_name,
        "full_name": current_user.full_name,
        "created_at": current_user.created_at.isoformat()
    }


@router.post("/logout")
async def logout():
    """
    Déconnexion (côté client, supprimer le token)
    """
    return {"message": "Déconnexion réussie"}