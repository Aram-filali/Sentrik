from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):

    # Base de données
    DATABASE_URL: str = "postgresql://postgres:postgres123@localhost:5432/sentrix_db"
    
    # API
    API_V1_PREFIX: str = "/api/v1"
    PROJECT_NAME: str = "Sentrix"
    VERSION: str = "1.0.0"
    
    # Sécurité
    SECRET_KEY: str = "change-this-secret-key-in-production"
    
    # Limites
    MAX_FILE_SIZE: int = 10 * 1024 * 1024  # 10 MB
    
    # Debug
    DEBUG: bool = True
    
    class Config:
        env_file = ".env"
        case_sensitive = True


# Instance globale des settings
settings = Settings()