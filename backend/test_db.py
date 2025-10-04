from app.core.database import engine, Base
from app.models import Analysis, Feedback, Keyword

print ("Connexion à PostgreSQL")

try:
    connection= engine.connect()
    print ("Connexion réussie")
    connection.close()

    print("\n Création des tables")
    Base.metadata.create_all(bind=engine)
    print("Tables créées avec succès")

    print("\n Tables créées")
    print(" - analyses")
    print(" - feedbacks")
    print(" - keywords")
except Exception as e:
    print(f" Erreur: {e}")