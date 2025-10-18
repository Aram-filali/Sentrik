from logging.config import fileConfig
from sqlalchemy import engine_from_config
from sqlalchemy import pool
from alembic import context
import os
import sys
from dotenv import load_dotenv

# Ajouter le dossier parent (backend/) au path Python
# Pour que Python trouve le module 'app'
backend_path = os.path.dirname(os.path.dirname(__file__))
sys.path.insert(0, backend_path)

# Charger les variables d'environnement depuis .env
load_dotenv()

# Configuration Alembic
config = context.config

# Récupérer l'URL de la base depuis .env
database_url = os.getenv("DATABASE_URL")
if database_url:
    config.set_main_option("sqlalchemy.url", database_url)

# Configuration du logging
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# IMPORTANT : Importer Base depuis app.core.database (pas depuis models)
try:
    from app.core.database import Base
    target_metadata = Base.metadata
    print("✅ Import de Base réussi depuis app.core.database")
except ImportError as e:
    print(f"❌ Erreur d'import de Base: {e}")
    print(f"📂 Chemin Python: {sys.path}")
    raise

# Importer tous les modèles pour qu'Alembic les détecte
try:
    from app.models import Analysis, Feedback, Keyword
    print("✅ Import des modèles réussi")
except ImportError as e:
    print(f"⚠️ Attention: Impossible d'importer les modèles: {e}")
    # Ne pas bloquer si les modèles ne sont pas encore créés


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection, 
            target_metadata=target_metadata
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()