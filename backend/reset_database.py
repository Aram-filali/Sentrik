from app.core.database import engine, Base
from app.models import Analysis, Feedback, Keyword
from sqlalchemy import text

response = input("\n Supprimer TOUTES les données ? (oui/non) : ")

if response.lower() != "oui":
    print(" Opération annulée")
    exit()

try:
    print("\n🗑️ Suppression des anciennes tables...")
    Base.metadata.drop_all(bind=engine)
    print(" Tables supprimées")
    
    print("\n🔧 Création des nouvelles tables...")
    Base.metadata.create_all(bind=engine)
    print(" Tables créées")
    
    # Vérifier les tables créées
    with engine.connect() as conn:
        result = conn.execute(text("""
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
        """))
        tables = [row[0] for row in result]
    
    print(f"\n Tables créées : {tables}")
    
    # Vérifier les colonnes de feedbacks
    with engine.connect() as conn:
        result = conn.execute(text("""
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'feedbacks'
        """))
        columns = [(row[0], row[1]) for row in result]
    
    print(f"\n Colonnes de feedbacks :")
    for col_name, col_type in columns:
        print(f"   - {col_name}: {col_type}")
    
    print("RESET TERMINÉ")


except Exception as e:
    print(f"\n Erreur : {e}")