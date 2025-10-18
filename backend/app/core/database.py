from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

# Créer le moteur de base de données
engine = create_engine(
    settings.DATABASE_URL,
    echo=True,  # Affiche les requêtes SQL (désactiver en prod)
    pool_pre_ping=True  # Vérifie la connexion avant utilisation
)

# Session factory
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base pour les modèles SQLAlchemy
Base = declarative_base()

# Dependency pour FastAPI
def get_db():
    """
    Crée une session de base de données
    Utiliser avec Depends() dans FastAPI
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Fonction utilitaire
def init_db():
    """Initialise la base de données (crée les tables)"""
    Base.metadata.create_all(bind=engine)
    print("✅ Base de données initialisée!")

def test_connection():
    """Test la connexion à PostgreSQL"""
    try:
        db = SessionLocal()
        db.execute("SELECT 1")
        db.close()
        print("✅ Connexion PostgreSQL réussie!")
        return True
    except Exception as e:
        print(f"❌ Erreur de connexion: {e}")
        return False