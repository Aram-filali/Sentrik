#!/usr/bin/env python3
"""
🔥 Script de reset complet de la base de données PostgreSQL avec Alembic
⚠️ ATTENTION : Ceci va SUPPRIMER TOUTES LES DONNÉES !

Usage:
    python reset_db.py
"""

import os
import sys
import shutil
import subprocess
import psycopg2
from pathlib import Path
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
import time

# ===================================
# ✅ CONFIGURATION - MODIFIEZ ICI
# ===================================
DB_CONFIG = {
    'dbname': 'sentrix_db',           # Nom de votre base de données
    'user': 'postgres',            # Utilisateur PostgreSQL
    'password': 'postgres123',                # Mot de passe (laisser vide si pas de mdp)
    'host': 'localhost',           # Hôte
    'port': '5432'                 # Port
}

# Couleurs pour le terminal
class Colors:
    HEADER = '\033[95m'
    OKBLUE = '\033[94m'
    OKCYAN = '\033[96m'
    OKGREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'
    UNDERLINE = '\033[4m'

def print_colored(message, color=Colors.OKGREEN):
    """Affiche un message coloré"""
    print(f"{color}{message}{Colors.ENDC}")

def print_step(step_num, total, message):
    """Affiche une étape numérotée"""
    print(f"\n{Colors.OKBLUE}{Colors.BOLD}📋 Étape {step_num}/{total} : {message}{Colors.ENDC}")

def print_success(message):
    """Affiche un message de succès"""
    print(f"   {Colors.OKGREEN}✅ {message}{Colors.ENDC}")

def print_error(message):
    """Affiche un message d'erreur"""
    print(f"   {Colors.FAIL}❌ {message}{Colors.ENDC}")

def print_warning(message):
    """Affiche un avertissement"""
    print(f"   {Colors.WARNING}⚠️  {message}{Colors.ENDC}")

def confirm_reset():
    """Demande confirmation avant le reset"""
    print_colored("\n🔥 ===== RESET COMPLET DE LA BASE DE DONNÉES =====\n", Colors.FAIL + Colors.BOLD)
    print_warning("ATTENTION : Cette opération va :")
    print("   1. Supprimer toutes les tables")
    print("   2. Supprimer tous les types ENUM")
    print("   3. Supprimer l'historique des migrations Alembic")
    print("   4. Recréer la base depuis zéro")
    print()
    
    response = input(f"{Colors.WARNING}Êtes-vous sûr de vouloir continuer ? (oui/non) : {Colors.ENDC}")
    
    if response.lower() != 'oui':
        print_error("Opération annulée.")
        sys.exit(0)

def get_db_connection(dbname='postgres'):
    """Créer une connexion PostgreSQL"""
    try:
        config = DB_CONFIG.copy()
        config['dbname'] = dbname
        
        # Retirer password si vide
        if not config['password']:
            del config['password']
        
        conn = psycopg2.connect(**config)
        return conn
    except psycopg2.Error as e:
        print_error(f"Erreur de connexion PostgreSQL: {e}")
        print_warning("💡 Vérifiez vos credentials dans DB_CONFIG")
        sys.exit(1)

def terminate_connections(cursor, db_name):
    """Terminer toutes les connexions actives à la base"""
    try:
        cursor.execute(f"""
            SELECT pg_terminate_backend(pg_stat_activity.pid)
            FROM pg_stat_activity
            WHERE pg_stat_activity.datname = '{db_name}'
              AND pid <> pg_backend_pid();
        """)
        print_success(f"Connexions à '{db_name}' terminées")
    except Exception as e:
        print_warning(f"Impossible de terminer les connexions: {e}")

def drop_database(db_name):
    """Supprimer la base de données"""
    print(f"   🗑️  Suppression de la base '{db_name}'...")
    
    conn = get_db_connection('postgres')
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cursor = conn.cursor()
    
    try:
        # Terminer les connexions
        terminate_connections(cursor, db_name)
        
        # Supprimer la base
        cursor.execute(f"DROP DATABASE IF EXISTS {db_name};")
        print_success(f"Base '{db_name}' supprimée")
        
    except psycopg2.Error as e:
        print_error(f"Erreur lors de la suppression: {e}")
    finally:
        cursor.close()
        conn.close()

def create_database(db_name):
    """Créer une nouvelle base de données"""
    print(f"   ➕ Création de la base '{db_name}'...")
    
    conn = get_db_connection('postgres')
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cursor = conn.cursor()
    
    try:
        cursor.execute(f"CREATE DATABASE {db_name};")
        print_success(f"Base '{db_name}' créée")
    except psycopg2.Error as e:
        print_error(f"Erreur lors de la création: {e}")
        sys.exit(1)
    finally:
        cursor.close()
        conn.close()

def drop_enum_types(db_name):
    """Supprimer tous les types ENUM"""
    print("   🗑️  Suppression des types ENUM...")
    
    conn = get_db_connection(db_name)
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cursor = conn.cursor()
    
    enum_types = [
        'sentimentenum',
        'subscriptiontier',
        'analysistype',
        'userstatus'
    ]
    
    try:
        for enum_type in enum_types:
            cursor.execute(f"DROP TYPE IF EXISTS {enum_type} CASCADE;")
        
        # Créer l'extension UUID
        cursor.execute('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";')
        
        print_success("Types ENUM supprimés et extension UUID créée")
    except psycopg2.Error as e:
        print_warning(f"Erreur lors de la suppression des ENUMs: {e}")
    finally:
        cursor.close()
        conn.close()

def clean_alembic_versions():
    """Supprimer les fichiers de migration Alembic"""
    versions_dir = Path("alembic/versions")
    
    if not versions_dir.exists():
        print_warning("Dossier alembic/versions introuvable")
        return
    
    print("   🗑️  Suppression des fichiers de migration...")
    
    # Supprimer tous les .py sauf __init__.py
    for file in versions_dir.glob("*.py"):
        if file.name != "__init__.py":
            file.unlink()
            print(f"      Supprimé: {file.name}")
    
    # S'assurer que __init__.py existe
    init_file = versions_dir / "__init__.py"
    if not init_file.exists():
        init_file.touch()
    
    print_success("Fichiers de migration supprimés")

def clean_python_cache():
    """Nettoyer le cache Python"""
    print("   🧹 Nettoyage du cache Python...")
    
    count = 0
    
    # Supprimer __pycache__
    for pycache in Path(".").rglob("__pycache__"):
        shutil.rmtree(pycache, ignore_errors=True)
        count += 1
    
    # Supprimer .pyc
    for pyc in Path(".").rglob("*.pyc"):
        pyc.unlink(missing_ok=True)
        count += 1
    
    print_success(f"Cache Python nettoyé ({count} fichiers/dossiers)")

def run_command(command, description):
    """Exécuter une commande shell"""
    print(f"   🔄 {description}...")
    
    try:
        result = subprocess.run(
            command,
            shell=True,
            check=True,
            capture_output=True,
            text=True
        )
        print_success(description)
        return True
    except subprocess.CalledProcessError as e:
        print_error(f"{description} - Erreur")
        print(f"      {e.stderr}")
        return False

def activate_venv():
    """Activer l'environnement virtuel si présent"""
    venv_path = Path("venv")
    
    if venv_path.exists():
        print("   🐍 Environnement virtuel détecté")
        
        # Ajouter venv au PATH pour les commandes suivantes
        if sys.platform == "win32":
            venv_python = venv_path / "Scripts" / "python.exe"
        else:
            venv_python = venv_path / "bin" / "python"
        
        if venv_python.exists():
            print_success(f"Utilisation de: {venv_python}")
            return str(venv_python)
    
    return sys.executable

def create_alembic_migration(python_cmd):
    """Créer une nouvelle migration Alembic"""
    print("   📝 Génération de la migration...")
    
    cmd = f'{python_cmd} -m alembic revision --autogenerate -m "Initial migration with optional auth"'
    
    try:
        result = subprocess.run(
            cmd,
            shell=True,
            check=True,
            capture_output=True,
            text=True
        )
        
        print_success("Migration créée")
        
        # Afficher les fichiers détectés
        if "Detected" in result.stdout:
            for line in result.stdout.split('\n'):
                if "Detected" in line:
                    print(f"      {line.strip()}")
        
        return True
    except subprocess.CalledProcessError as e:
        print_error("Erreur lors de la création de la migration")
        print(f"      {e.stderr}")
        return False

def apply_alembic_migration(python_cmd):
    """Appliquer les migrations Alembic"""
    print("   🚀 Application des migrations...")
    
    cmd = f'{python_cmd} -m alembic upgrade head'
    
    try:
        result = subprocess.run(
            cmd,
            shell=True,
            check=True,
            capture_output=True,
            text=True
        )
        
        print_success("Migrations appliquées")
        
        # Afficher les migrations appliquées
        for line in result.stdout.split('\n'):
            if "Running upgrade" in line:
                print(f"      {line.strip()}")
        
        return True
    except subprocess.CalledProcessError as e:
        print_error("Erreur lors de l'application des migrations")
        print(f"      {e.stderr}")
        return False

def verify_database(db_name):
    """Vérifier que la base est correctement créée"""
    print("\n   🔍 Vérification de la base de données...")
    
    conn = get_db_connection(db_name)
    cursor = conn.cursor()
    
    try:
        # Lister les tables
        cursor.execute("""
            SELECT tablename FROM pg_tables 
            WHERE schemaname = 'public'
            ORDER BY tablename;
        """)
        
        tables = cursor.fetchall()
        
        if tables:
            print_success(f"{len(tables)} table(s) créée(s):")
            for table in tables:
                print(f"      • {table[0]}")
        else:
            print_warning("Aucune table trouvée")
        
    except psycopg2.Error as e:
        print_error(f"Erreur de vérification: {e}")
    finally:
        cursor.close()
        conn.close()

def print_summary():
    """Afficher le résumé final"""
    print_colored("\n✅ ===== RESET TERMINÉ AVEC SUCCÈS =====\n", Colors.OKGREEN + Colors.BOLD)
    
    print("📊 État actuel :")
    print("   • Base de données : VIDE et prête à l'emploi")
    print("   • Migrations Alembic : Nouvelle version initiale")
    print("   • Cache Python : Nettoyé")
    print()
    print("🎯 Prochaines étapes :")
    print("   1. Vérifier la structure : alembic current")
    print("   2. Créer un utilisateur test (optionnel)")
    print("   3. Démarrer l'application : uvicorn app.main:app --reload")
    print()

def main():
    """Fonction principale"""
    try:
        # Afficher la configuration
        print_colored("\n📋 Configuration :", Colors.OKBLUE)
        print(f"   Database: {DB_CONFIG['dbname']}")
        print(f"   User: {DB_CONFIG['user']}")
        print(f"   Host: {DB_CONFIG['host']}:{DB_CONFIG['port']}")
        
        # Confirmer
        confirm_reset()
        
        # Étape 1 : Nettoyer Alembic
        print_step(1, 5, "Suppression de l'historique des migrations")
        clean_alembic_versions()
        
        # Étape 2 : Reset de la base de données
        print_step(2, 5, "Suppression et recréation de la base")
        drop_database(DB_CONFIG['dbname'])
        create_database(DB_CONFIG['dbname'])
        drop_enum_types(DB_CONFIG['dbname'])
        
        # Étape 3 : Nettoyer le cache Python
        print_step(3, 5, "Nettoyage du cache Python")
        clean_python_cache()
        
        # Étape 4 : Créer la migration
        print_step(4, 5, "Création d'une nouvelle migration initiale")
        python_cmd = activate_venv()
        
        if not create_alembic_migration(python_cmd):
            print_error("Échec de la création de la migration")
            sys.exit(1)
        
        # Étape 5 : Appliquer les migrations
        print_step(5, 5, "Application des migrations")
        
        if not apply_alembic_migration(python_cmd):
            print_error("Échec de l'application des migrations")
            sys.exit(1)
        
        # Vérification
        verify_database(DB_CONFIG['dbname'])
        
        # Résumé
        print_summary()
        
    except KeyboardInterrupt:
        print_colored("\n\n⚠️  Opération interrompue par l'utilisateur", Colors.WARNING)
        sys.exit(1)
    except Exception as e:
        print_error(f"Erreur inattendue: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()