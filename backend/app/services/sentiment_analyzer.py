from transformers import pipeline
import logging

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
                device=-1 #CPU=-1 and GPU=0
            )
        except Exception as e:
            logger.error(f" erreur lors du chargement du modee : {e}")
            raise
    def analyze(self, text: str) -> dict:
        if not text or not text.strip():
            return {
                "sentiment": "neutral",
                "confidence": 0.0,
                "raw_label": "empty",
                "text": text,
                "error":"text vide"
            }
        if len(text) > 512:
            text= text[:512]
        try:
            #appeler le modele BERT
            result= self.model(text)[0]

            raw_label=result['label']
            confidence=result['score']

            sentiment= self._convert_to_sentiment(raw_label)

            return {
                "sentiment": sentiment,
                "confidence":round(confidence,2),
                "raw_label":raw_label,
                "text": text[:100]+ "..." if len(text) >100 else text
            }
        except Exception as e:
            logger.error(f" erreur lors de l'analyse: {e}")
            return {
                "sentiment": "neutral",
                "confidence":0.0,
                "raw_label":"error",
                "text": text[:100],
                "error":str(e)
            }
        
    def _convert_to_sentiment(self, label: str) -> str:
        #convertir les etoiles en sentiments simple
        if "1 star" in label or "2 stars" in label:
            return "negative"
        elif "3 stars" in label:
            return "neutral"
        else:
            return "positive"
        
    def analyze_batch(self, texts: list) -> list:
        #analyser plusieurs textes en une fois (plus rapide)
        results=[]
        for text in texts:
            result=self.analyze(text)
            results.append(result)

        return results
    
sentiment_analyzer= None

def get_sentiment_analyzer() -> SentimentAnalyzer:
    #obtenir l'instance du service d'analyse
    global sentiment_analyzer

    if sentiment_analyzer is None:
        sentiment_analyzer = SentimentAnalyzer()
    return sentiment_analyzer