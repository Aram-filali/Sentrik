from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from pathlib import Path
import logging
from typing import Dict, List
from datetime import datetime
from sqlalchemy.orm import Session

from app.models import SentimentEnum

from app.services.file_parser import FileParser
from app.services.sentiment_analyzer import SentimentAnalyzer
from app.core.database import SessionLocal
from app.models import Analysis, Feedback, Keyword

logger= logging.getLogger(__name__)

router= APIRouter(prefix="/api", tags=["analyze"])

BASE_DIR= Path(__file__).resolve().parent.parent.parent

UPLOAD_DIR =BASE_DIR /"uploads"

file_parser= FileParser()
sentiment_analyzer =SentimentAnalyzer()

@router.post("/analyze/{file_id}")
async def analyze_file(file_id: str):
    try:
        logger.info(f" Debut analyse du fichier: {file_id}")
 # 1. VÉRIFIER QUE LE FICHIER EXISTE
        matching_files= list(UPLOAD_DIR.glob(f"{file_id}.*"))
        if not matching_files:
            raise HTTPException(status_code=404, detail="Fichier non trouvé")

        file_path= matching_files[0]
        logger.info(f"Ficher trouvé {file_path.name}")
# 2. PARSER LE FICHIER
        logger.info(f"Parsing du fichier...")
        parse_result= file_parser.parse_file(file_path)

        df =parse_result["dataframe"]
        review_col =parse_result["review_column"]
        rating_col=parse_result["rating_column"]

        logger.info(f" {len(df)} avis a analyser")
# 3. ANALYSER CHAQUE AVIS    

        logger.info(f" Analyse de sentiment en cours ...")

        analyses=[]
        positive_count= 0
        negative_count= 0
        neutral_count= 0

        for idx, row in df.iterrows():
            review_text= str(row[review_col])

            sentiment_result = sentiment_analyzer.analyze_sentiment(review_text)
            if sentiment_result:
                if sentiment_result['label']== 'Positif':
                    positive_count+=1
                elif sentiment_result['label']== 'Négatif':
                    negative_count +=1

                else:
                    neutral_count+=1
                
                analysis_entry= {
                    "text": review_text[:200],
                    "sentiment": sentiment_result['label'],
                    "score": sentiment_result['score'],
                    "confidence": sentiment_result['confidence'],
                    "stars": sentiment_result['stars']
                }

                if rating_col:
                    analysis_entry["original_rating"] = float(row[rating_col])

                analyses.append(analysis_entry)
            # Log de progression tous les 50 avis
            if (idx +1) % 50 ==0:
                logger.info(f" {idx +1}/{len(df)} avis analysées...")

        logger.info(f" Analyse terminée: {len(analyses)} avis traités")

# 4. CALCULER LES STATISTIQUES
        total_reviews= len(analyses)

        positive_pct = (positive_count /total_reviews *100) if total_reviews > 0 else 0
        negative_pct = (negative_count /total_reviews *100) if total_reviews > 0 else 0
        neutral_pct = (neutral_count /total_reviews *100) if total_reviews > 0 else 0

        avg_score= sum([a['score'] for a in analyses]) / total_reviews if total_reviews > 0 else 0
        avg_confidence= sum([a['confidence'] for a in analyses]) /total_reviews if total_reviews > 0 else 0

        negative_reviews= [a for a in analyses if a['sentiment']== 'Négatif']
        negative_reviews_sorted= sorted(negative_reviews, key=lambda x: x['score'])
        top_negative= negative_reviews_sorted[:10]

        positive_reviews = [a for a in analyses if a['sentiment'] == 'Positif']
        positive_reviews_sorted = sorted(positive_reviews, key=lambda x: x['score'], reverse=True)
        top_positive = positive_reviews_sorted[:10]   
  # 5. EXTRAIRE LES MOTS-CLÉS NÉGATIFS
        problematic_keywords = [
                "arnaque", "nul", "mauvais", "horrible", "cassé", "défectueux",
                "déçu", "décevant", "lent", "bug", "erreur", "problème",
                "sav", "service", "livraison", "retard", "qualité", "cher"
        ]

        keyword_counts = {kw: 0 for kw in problematic_keywords}

        for review in negative_reviews:
            text_lower = review['text'].lower()
            for keyword in problematic_keywords:
                if keyword in text_lower:
                    keyword_counts[keyword] +=1
        
        top_keywords= sorted (
            [(kw, count) for kw, count in keyword_counts.items() if count > 0],
            key=lambda x: x[1],
            reverse=True
        )[:10]
# 6. SAUVEGARDER EN BASE DE DONNÉES
        # Convertir les sentiments FR → EN pour correspondre à l'enum PostgreSQL

        def normalize_sentiment(label: str) -> SentimentEnum:
            label = label.lower().strip()
            if label.startswith("pos") or label.startswith("positif"):
                return SentimentEnum.POSITIVE
            elif label.startswith("neg") or label.startswith("négatif"):
                return SentimentEnum.NEGATIVE
            else:
                return SentimentEnum.NEUTRAL

        logger.info("Sauvegarde dans la base de données...")

        db = SessionLocal()
        try:
            # Créer une entrée d'analyse
            analysis = Analysis(
                file_name=file_path.name,
                total_feedbacks=total_reviews,
                positive_count=positive_count,
                negative_count=negative_count,
                neutral_count=neutral_count,
                created_at=datetime.utcnow()
            )
            db.add(analysis)
            db.flush()  


            # Créer les feedbacks associés
            for a in analyses:
                sentiment_enum = normalize_sentiment(a['sentiment'])
                logger.info(f"Sentiment avant insertion : {sentiment_enum}")
                
                feedback = Feedback(
                    analysis_id=analysis.id,
                    text=a["text"],
                    sentiment=sentiment_enum.value,
                    confidence=a["confidence"],
                    date=datetime.utcnow()
                )
                db.add(feedback)
            

            # Créer les mots-clés problématiques
            for kw, count in top_keywords:
                keyword = Keyword(
                    analysis_id=analysis.id,
                    keyword=kw,
                    frequency=count,
                    sentiment="negative"
                )
                db.add(keyword)

            db.commit()
            analysis_id = analysis.id

            logger.info(f"✅ Analyse {analysis_id} enregistrée ({len(analyses)} feedbacks, {len(top_keywords)} mots-clés)")

        except Exception as e:
            db.rollback()
            logger.error(f" Erreur lors de la sauvegarde : {e}")
            raise HTTPException(status_code=500, detail=f"Erreur de sauvegarde en base : {str(e)}")
        finally:
            db.close()


# 7. RETOURNER LES RÉSULTATS
        result= {
            "success": True,
            "file_id": file_id,
            "file_name": file_path.name,
            "analysis_id": str(analysis_id),
            "statistics": {
                "total_reviews": total_reviews,
                "positive_count": positive_count,
                "negative_count": negative_count,
                "neutral_count": neutral_count,
                "positive_percentage": round(positive_pct, 1),
                "negative_percentage": round(negative_pct, 1),
                "neutral_percentage": round(neutral_pct, 1),
                "average_score": round(avg_score, 2),
                "average_confidence": round(avg_confidence, 1)
            },
            "top_negative_reviews": top_negative,
            "top_positive_reviews": top_positive,
            "problematic_keywords": [
                {"keyword": kw, "count": count} 
                for kw, count in top_keywords
            ],
            
            "metadata": {
                "review_column": review_col,
                "rating_column": rating_col,
                "processed_at": "2025-10-10"
            }           
        }  
        logger.info(f" Analyse complete terminée pour {file_id}")

        return JSONResponse(content=result, status_code=200)

    except HTTPException as he:
        logger.error(f" Erreur HTTP: {he.detail}")
        raise he   
    
    except Exception as e:
        logger.error(f" Erreur analyse: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Erreur lors de l'analyse: {str(e)}"
        )
    
@router.get("/results/{file_id}") 
async def get_results(file_id: str): 
    return { "message": "Utiliser POST /api/analyze/{file_id} pour lancer l'analyse",
             "file_id": file_id }