from transformers import pipeline
import logging
from typing import Dict, Optional

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class SentimentAnalyzer:
     #service d'analyse de sentiment utilisant BERT multiligual
    def __init__(self):
        #initialisation du modele BERT au demarrage
        logger.info("chargement du modele BERT")

        try:
            self.model=pipeline(
                "sentiment-analysis",
                model="nlptown/bert-base-multilingual-uncased-sentiment",
                truncation=True,
                max_length=512
            )
            logger.info("Modele chargé avec succès")

        except Exception as e:
            logger.error(f" erreur lors du chargement du modee : {e}")
            raise

        
    def analyze_sentiment(self, text: str) -> Optional[Dict]:
        # 1. VALIDATION DU TEXTE
        if not text or not isinstance(text, str):
            logger.warning("Texte invalide")
            return None
        
        # Nettoyer le texte (espaces superflus)
        text= text.strip()

        if len(text) ==0:
            logger.warning("Texte vide apres nettoyage")
            return None
        
        # Limiter la taille (BERT max = 512 tokens ≈ 2000 caractères)
        if len(text) >2000:
            logger.info(f"texte tronqué de {len(text)} à 2000 caracteres ")
            text= text[:2000]

# 2. ANALYSE PAR LE MODÈLE
        try:
            #appeler le modele BERT
            result= self.model(text)[0]

            # Le modèle retourne : {'label': '5 stars', 'score': 0.95}
            stars= int(result['label'].split()[0]) #extraire le chiffre
            confidence= result['score']*100 # convertir en pourcentage

            # 3. CONVERSION EN SCORE NORMALISÉ (-1 à 1)
            # 1 star = -1.0 | 2 stars = -0.5 | 3 stars = 0.0 | 4 stars = 0.5 | 5 stars = 1.0
            score = (stars -3) /2.0

            #4. DETERMINATION DU LABEL
            if stars <= 2:
                label= "Négatif"
            elif stars ==3:
                label="Neutre"
            else:
                label="Positif"

            #5. RESULTAT FINAL
            analysis= {
                "label": label,
                "score":round(score,2),
                "confidence": round(confidence,2),
                "stars": stars,
                "original_text": text[:100] + "..." if len(text) > 100 else text
            }

            logger.info(f" Analyse reussie: {label} ({stars}⭐) - Confidence: {confidence: .1f}%")
            return analysis

        except Exception as e:
            logger.error(f" erreur lors de l'analyse: {e}")
            return None
        
        
    def analyze_batch(self, texts: list) -> list:
        #analyser plusieurs textes en une fois (plus rapide)
        results=[]
        for i,text in enumerate(texts,1):
            result=self.analyze_sentiment(text)
            results.append(result)

        return results
    
sentiment_analyzer= None

def get_sentiment_analyzer() -> SentimentAnalyzer:
    #obtenir l'instance du service d'analyse
    global sentiment_analyzer

    if sentiment_analyzer is None:
        sentiment_analyzer = SentimentAnalyzer()
    return sentiment_analyzer


# ============================================
# PARTIE 3 : TESTS INTEGRES
#Cette partie permet de tester le fichier directement 
#sans avoir besoin d'une API ou d'un autre script.
# ============================================

if __name__ == "__main__":
    print("\n" + "="*60)
    print("🧪 TESTS D'ANALYSE DE SENTIMENT")
    print("="*60 + "\n")
    
    # Initialiser l'analyseur
    analyzer = SentimentAnalyzer()
    
    # 10 EXEMPLES DE TEST (français)
    test_cases = [
        # POSITIFS (3)
        "Excellent produit ! Livraison rapide et service client au top. Je recommande vivement !",
        "Très satisfait de mon achat. La qualité est au rendez-vous et le prix est correct.",
        "Parfait, exactement ce que je cherchais. Fonctionne à merveille.",
        
        # NÉGATIFS (4)
        "Horrible ! Le produit est arrivé cassé et le SAV ne répond pas. À fuir absolument.",
        "Très déçu, la qualité n'est pas au rendez-vous. Ne correspond pas du tout à la description.",
        "Arnaque complète ! Le produit ne fonctionne pas et impossible de se faire rembourser.",
        "Mauvaise expérience, livraison en retard et produit défectueux. Je ne recommande pas.",
        
        # NEUTRES (3)
        "Le produit est correct, sans plus. Rien d'exceptionnel mais fait le job.",
        "Rapport qualité prix acceptable. Conforme à la description.",
        "C'est bien, mais j'ai vu mieux ailleurs pour le même prix.",
    ]
    
    # Analyser chaque cas
    for i, text in enumerate(test_cases, 1):
        print(f"\n📝 TEST {i}/10")
        print(f"Texte: {text[:80]}...")
        
        result = analyzer.analyze_sentiment(text)
        
        if result:
            print(f"✅ Résultat:")
            print(f"   Label: {result['label']}")
            print(f"   Score: {result['score']}")
            print(f"   Stars: {result['stars']}⭐")
            print(f"   Confiance: {result['confidence']}%")
        else:
            print("❌ Échec de l'analyse")
    
    print("\n" + "="*60)
    print("✅ TESTS TERMINÉS")
    print("="*60 + "\n")