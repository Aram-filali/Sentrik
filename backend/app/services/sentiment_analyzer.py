from transformers import pipeline
import logging
from typing import Dict, Optional

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class SentimentAnalyzer:
    """
    Service responsible for sentiment analysis using a pre-trained BERT model.
    Uses the 'nlptown/bert-base-multilingual-uncased-sentiment' model from Hugging Face.
    """
    def __init__(self):
        # Initialize the BERT model on startup
        logger.info("Initializing BERT sentiment analysis model...")

        try:
            # We use a pipeline for ease of use. 
            # The model is multilingual (FR, EN, DE, ES, etc.)
            self.model = pipeline(
                "sentiment-analysis",
                model="nlptown/bert-base-multilingual-uncased-sentiment",
                truncation=True,
                max_length=512
            )
            logger.info("Model loaded successfully.")

        except Exception as e:
            logger.error(f"Failed to load AI model: {e}")
            raise

    def is_likely_review(self, text: str) -> bool:
        """
        Determines if the text looks like a customer review or personal opinion.
        Filters out very short text or text without feedback indicators.
        """
        if not text or len(str(text).strip()) < 5:
            return False
            
        # Keywords typically found in reviews/opinions (FR/EN)
        feedback_indicators = [
            "je", "j'", "mon", "me", "ma", "mes", "nous", "notre", "nos", 
            "avis", "produit", "service", "client", "recommande", "satisfait", 
            "déçu", "bien", "très", "trop", "nul", "excellent", "mauvais",
            "parfait", "horrible", "qualité", "prix", "cher", "gratuit",
            "i ", "me ", "my ", "we ", "our ", "satisfied", "recommend", "best", "worst",
            "quality", "price", "delivery", "shipping"
        ]
        
        text_lower = str(text).lower()
        # Returns True if at least one indicator is found or expressive punctuation is used
        has_indicator = any(indicator in text_lower for indicator in feedback_indicators)
        has_expressive_punctuation = "!" in text_lower or "?" in text_lower
        
        return has_indicator or has_expressive_punctuation

    def analyze_sentiment(self, text: str) -> Optional[Dict]:
        """
        Analyzes the sentiment of a single string.
        Returns a dictionary with label, score, confidence, and stars.
        """
        # 1. Input Validation
        if not text or not isinstance(text, str):
            logger.warning("Invalid input text provided for analysis.")
            return None
        
        text = text.strip()
        if len(text) == 0:
            return None
        
        # BERT has a token limit (max 512 tokens). We truncate to ~2000 chars for safety.
        if len(text) > 2000:
            logger.info(f"Text truncated from {len(text)} to 2000 characters.")
            text = text[:2000]

        # 2. Model Inference
        try:
            # Call the Hugging Face pipeline
            result = self.model(text)[0]

            # The model returns labels like '1 star', '5 stars'
            stars = int(result['label'].split()[0])
            confidence = result['score'] * 100 

            # 3. Score Normalization (-1 to 1)
            # 1 star = -1.0 | 2 stars = -0.5 | 3 stars = 0.0 | 4 stars = 0.5 | 5 stars = 1.0
            score = (stars - 3) / 2.0

            # 4. Label Assignment
            if stars <= 2:
                label = "Négatif"
            elif stars == 3:
                label = "Neutre"
            else:
                label = "Positif"

            # 5. Build Result Object
            analysis = {
                "label": label,
                "score": round(score, 2),
                "confidence": round(confidence, 2),
                "stars": stars,
                "original_text": text[:100] + "..." if len(text) > 100 else text
            }

            logger.info(f"Analysis successful: {label} ({stars}⭐) - Confidence: {confidence:.1f}%")
            return analysis

        except Exception as e:
            logger.error(f"Error during sentiment analysis: {e}")
            return None
        
    def analyze_batch(self, texts: list) -> list:
        """
        Analyzes a list of texts. 
        Note: In production, this could be optimized using GPU batching.
        """
        results = []
        for i, text in enumerate(texts, 1):
            result = self.analyze_sentiment(text)
            results.append(result)

        return results
    
sentiment_analyzer = None

def get_sentiment_analyzer() -> SentimentAnalyzer:
    """
    Singleton pattern to ensure the heavy AI model is only loaded once.
    """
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