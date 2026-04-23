from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import JSONResponse
from pathlib import Path
import logging
from typing import Dict, List, Optional
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
import uuid

from app.services.file_parser import FileParser
from app.services.sentiment_analyzer import SentimentAnalyzer
from app.core.database import SessionLocal
from app.models import Analysis, Feedback, Keyword, SentimentEnum, User
from app.core.auth import get_current_user_optional, get_db 

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["analyze"])

BASE_DIR = Path(__file__).resolve().parent.parent.parent
UPLOAD_DIR = BASE_DIR / "uploads"

file_parser = FileParser()
sentiment_analyzer = SentimentAnalyzer()


@router.post("/analyze/{file_id}")
async def analyze_file(
    file_id: str,
    current_user: Optional[User] = Depends(get_current_user_optional),  # ✅ Optionnel
    db: Session = Depends(get_db)
):
    """
    Analyser un fichier avec ou sans authentification
    - Si connecté : sauvegarde liée au compte
    - Si anonyme : sauvegarde temporaire (24h)
    """
    try:
        is_anonymous = current_user is None
        user_id = current_user.id if current_user else None
        
        logger.info(f"🔍 Analyse du fichier: {file_id} | Mode: {'Anonyme' if is_anonymous else f'User {user_id}'}")

        # 1. VÉRIFIER QUE LE FICHIER EXISTE
        matching_files = list(UPLOAD_DIR.glob(f"{file_id}.*"))
        if not matching_files:
            raise HTTPException(status_code=404, detail="Fichier non trouvé")

        file_path = matching_files[0]
        logger.info(f"📁 Fichier trouvé: {file_path.name}")

        # 2. PARSER LE FICHIER
        logger.info(f"📊 Parsing du fichier...")
        
        try:
            parse_result = file_parser.parse_file(file_path)
        except ValueError as ve:
            logger.error(f"❌ Erreur parsing: {str(ve)}")
            raise HTTPException(status_code=400, detail=str(ve))

        df = parse_result["dataframe"]
        review_col = parse_result["review_column"]
        rating_col = parse_result["rating_column"]
 
        # --- VALIDATION DE LA NATURE DES DONNÉES ---
        # On vérifie si l'échantillon ressemble à des avis clients
        sample = df[review_col].head(10).astype(str).tolist()
        relevant_count = sum(1 for text in sample if sentiment_analyzer.is_likely_review(text))
        
        # Si moins de 20% de l'échantillon (ex: 2/10) ressemble à un avis
        # Cela permet d'éviter l'analyse "illogique" de données techniques
        if relevant_count < 2 and len(sample) >= 3:
            logger.warning(f"❌ Fichier non pertinent détecté (pertinence: {relevant_count}/{len(sample)})")
            raise HTTPException(
                status_code=400, 
                detail="Désolé, ce fichier ne semble pas contenir des avis clients. "
                       "Il ressemble à des données techniques ou administratives (ex: titres de projets academic). "
                       "L'analyse de sentiment n'aurait aucun sens ici."
            )

        if len(df) == 0:
            raise HTTPException(
                status_code=400,
                detail="Aucun avis valide trouvé dans le fichier."
            )

        logger.info(f"✅ {len(df)} avis à analyser")

        # 3. ANALYSER CHAQUE AVIS
        logger.info(f"🤖 Analyse de sentiment en cours...")

        analyses = []
        positive_count = 0
        negative_count = 0
        neutral_count = 0

        for idx, row in df.iterrows():
            review_text = str(row[review_col])
            
            if not review_text or review_text.strip() == '' or len(review_text.strip()) < 3:
                continue

            sentiment_result = sentiment_analyzer.analyze_sentiment(review_text)
            
            if sentiment_result:
                if sentiment_result['label'] == 'Positif':
                    positive_count += 1
                elif sentiment_result['label'] == 'Négatif':
                    negative_count += 1
                else:
                    neutral_count += 1
                
                analysis_entry = {
                    "text": review_text[:200],
                    "sentiment": sentiment_result['label'],
                    "score": sentiment_result['score'],
                    "confidence": sentiment_result['confidence'],
                    "stars": sentiment_result['stars']
                }

                if rating_col:
                    analysis_entry["original_rating"] = float(row[rating_col])

                analyses.append(analysis_entry)
            
            if (idx + 1) % 50 == 0:
                logger.info(f"   📈 {idx + 1}/{len(df)} avis analysés...")

        if len(analyses) == 0:
            raise HTTPException(
                status_code=400,
                detail="❌ Aucun avis n'a pu être analysé."
            )

        logger.info(f"✅ Analyse terminée: {len(analyses)} avis traités")

        # 4. CALCULER LES STATISTIQUES
        total_reviews = len(analyses)
        positive_pct = (positive_count / total_reviews * 100) if total_reviews > 0 else 0
        negative_pct = (negative_count / total_reviews * 100) if total_reviews > 0 else 0
        neutral_pct = (neutral_count / total_reviews * 100) if total_reviews > 0 else 0

        avg_score = sum([a['score'] for a in analyses]) / total_reviews if total_reviews > 0 else 0
        avg_confidence = sum([a['confidence'] for a in analyses]) / total_reviews if total_reviews > 0 else 0

        negative_reviews = [a for a in analyses if a['sentiment'] == 'Négatif']
        negative_reviews_sorted = sorted(negative_reviews, key=lambda x: x['score'])
        top_negative = negative_reviews_sorted[:10]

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
                    keyword_counts[keyword] += 1
        
        top_keywords = sorted(
            [(kw, count) for kw, count in keyword_counts.items() if count > 0],
            key=lambda x: x[1],
            reverse=True
        )[:10]

        # 6. SAUVEGARDER EN BASE DE DONNÉES
        logger.info(f"💾 Sauvegarde en base de données...")
        
        try:
            # ✅ Créer l'entrée Analysis (avec ou sans user_id)
            analysis = Analysis(
                file_name=file_path.name,
                created_at=datetime.utcnow(),
                total_feedbacks=total_reviews,
                positive_count=positive_count,
                negative_count=negative_count,
                neutral_count=neutral_count,
                user_id=user_id,  # ✅ Peut être NULL
                is_anonymous=is_anonymous,  # ✅ Flag anonyme
                expires_at=datetime.utcnow() + timedelta(hours=24) if is_anonymous else None  # ✅ Expiration
            )
            
            db.add(analysis)
            db.flush()
            
            logger.info(f"✅ Analysis créée avec ID: {analysis.id} | Anonyme: {is_anonymous}")
            
            # Sauvegarder les feedbacks
            for analysis_entry in analyses:
                sentiment_map = {
                    "Positif": SentimentEnum.POSITIVE,
                    "Négatif": SentimentEnum.NEGATIVE,
                    "Neutre": SentimentEnum.NEUTRAL
                }
                
                feedback = Feedback(
                    analysis_id=analysis.id,
                    text=analysis_entry['text'],
                    sentiment=sentiment_map[analysis_entry['sentiment']],
                    score=analysis_entry['score'],
                    confidence=analysis_entry['confidence'],
                    stars=analysis_entry['stars'],
                    date=datetime.utcnow()
                )
                db.add(feedback)
            
            logger.info(f"✅ {len(analyses)} feedbacks sauvegardés")
            
            # Sauvegarder les mots-clés
            for keyword_data in top_keywords:
                keyword = Keyword(
                    analysis_id=analysis.id,
                    keyword=keyword_data[0],
                    frequency=keyword_data[1],
                    sentiment="negative"
                )
                db.add(keyword)
            
            logger.info(f"✅ {len(top_keywords)} mots-clés sauvegardés")
            
            db.commit()
            logger.info(f"✅ Sauvegarde BDD terminée")
            
            analysis_id = str(analysis.id)
            
        except Exception as e:
            db.rollback()
            logger.error(f"❌ Erreur sauvegarde BDD: {e}")
            raise

        # 7. RETOURNER LES RÉSULTATS
        result = {
            "success": True,
            "analysis_id": analysis_id,
            "file_id": file_id,
            "filename": file_path.name,
            "is_anonymous": is_anonymous,  # ✅ Indiquer si anonyme

            "statistics": {
                "total_reviews": total_reviews,
                "positive_count": positive_count,
                "negative_count": negative_count,
                "neutral_count": neutral_count,
                "positive_percentage": round(positive_pct, 1),
                "negative_percentage": round(negative_pct, 1),
                "neutral_percentage": round(neutral_pct, 1),
                "average_score": round(avg_score, 2),
                "average_confidence": round(avg_confidence, 3)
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
                "processed_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S"),
                "expires_at": (datetime.utcnow() + timedelta(hours=24)).strftime("%Y-%m-%d %H:%M:%S") if is_anonymous else None
            }           
        }
        
        logger.info(f"✅ Analyse complète terminée pour {file_id}")

        return JSONResponse(content=result, status_code=200)

    except HTTPException as he:
        logger.error(f"❌ Erreur HTTP: {he.detail}")
        raise he   
    
    except Exception as e:
        logger.error(f"❌ Erreur analyse: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Erreur lors de l'analyse: {str(e)}"
        )


@router.get("/results/{analysis_id}")
async def get_results(
    analysis_id: str,
    current_user: Optional[User] = Depends(get_current_user_optional),  # ✅ Optionnel
    db: Session = Depends(get_db)
):
    """
    Récupérer les résultats d'une analyse
    - Si anonyme : accessible pendant 24h
    - Si connecté : vérifier ownership
    """
    try:
        logger.info(f"📊 Récupération des résultats pour analysis_id: {analysis_id}")
        
        try:
            analysis_uuid = uuid.UUID(analysis_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="ID invalide")
        
        # ✅ Récupérer l'analyse
        analysis = db.query(Analysis).filter(Analysis.id == analysis_uuid).first()
        
        if not analysis:
            raise HTTPException(status_code=404, detail="Analyse non trouvée")
        
        # ✅ Vérifier les permissions
        if analysis.is_anonymous:
            # Analyse anonyme : vérifier expiration
            if analysis.expires_at and analysis.expires_at < datetime.utcnow():
                raise HTTPException(status_code=410, detail="Analyse expirée (24h dépassées)")
        else:
            # Analyse avec compte : vérifier ownership
            if not current_user or analysis.user_id != current_user.id:
                raise HTTPException(status_code=403, detail="Accès non autorisé")
        
        logger.info(f"✅ Analyse trouvée: {analysis.file_name}")
        
        # Récupérer les feedbacks
        feedbacks = db.query(Feedback).filter(
            Feedback.analysis_id == analysis_uuid
        ).all()
        
        logger.info(f"✅ {len(feedbacks)} feedbacks récupérés")
        
        # Convertir en format JSON
        analyses_list = []
        for feedback in feedbacks:
            sentiment_str = feedback.sentiment.value.capitalize()
            if sentiment_str == "Positive":
                sentiment_str = "Positif"
            elif sentiment_str == "Negative":
                sentiment_str = "Négatif"
            elif sentiment_str == "Neutral":
                sentiment_str = "Neutre"
            
            entry = {
                "text": feedback.text,
                "sentiment": sentiment_str,
                "score": feedback.score,
                "confidence": feedback.confidence,
                "stars": feedback.stars
            }
            analyses_list.append(entry)
        
        # Top reviews
        negative_reviews = [a for a in analyses_list if a['sentiment'] == 'Négatif']
        top_negative = sorted(negative_reviews, key=lambda x: x['score'])[:10]
        
        positive_reviews = [a for a in analyses_list if a['sentiment'] == 'Positif']
        top_positive = sorted(positive_reviews, key=lambda x: x['score'], reverse=True)[:10]
        
        # Récupérer les mots-clés
        keywords = db.query(Keyword).filter(
            Keyword.analysis_id == analysis_uuid
        ).order_by(Keyword.frequency.desc()).all()
        
        logger.info(f"✅ {len(keywords)} mots-clés récupérés")
        
        problematic_keywords = [
            {"keyword": kw.keyword, "count": kw.frequency}
            for kw in keywords
        ]
        
        # Formater la réponse
        result = {
            "success": True,
            "analysis_id": str(analysis.id),
            "filename": analysis.file_name,
            "upload_date": analysis.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "is_anonymous": analysis.is_anonymous,  # ✅ Flag anonyme
            
            "statistics": {
                "total_reviews": analysis.total_feedbacks,
                "positive_count": analysis.positive_count,
                "negative_count": analysis.negative_count,
                "neutral_count": analysis.neutral_count,
                "positive_percentage": round(
                    (analysis.positive_count / analysis.total_feedbacks * 100) if analysis.total_feedbacks > 0 else 0,
                    1
                ),
                "negative_percentage": round(
                    (analysis.negative_count / analysis.total_feedbacks * 100) if analysis.total_feedbacks > 0 else 0,
                    1
                ),
                "neutral_percentage": round(
                    (analysis.neutral_count / analysis.total_feedbacks * 100) if analysis.total_feedbacks > 0 else 0,
                    1
                ),
                "average_score": round(
                    sum([a['score'] for a in analyses_list]) / len(analyses_list) if analyses_list else 0,
                    2
                ),
                "average_confidence": round(
                    sum([a['confidence'] for a in analyses_list]) / len(analyses_list) if analyses_list else 0,
                    3
                )
            },
            
            "top_negative_reviews": top_negative,
            "top_positive_reviews": top_positive,
            "problematic_keywords": problematic_keywords,
            
            "metadata": {
                "retrieved_from": "database",
                "retrieved_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S"),
                "expires_at": analysis.expires_at.strftime("%Y-%m-%d %H:%M:%S") if analysis.expires_at else None
            }
        }
        
        logger.info(f"✅ Résultats formatés et retournés")
        
        return JSONResponse(content=result, status_code=200)
    
    except HTTPException as he:
        logger.error(f"❌ Erreur HTTP: {he.detail}")
        raise he
    
    except Exception as e:
        logger.error(f"❌ Erreur récupération: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Erreur lors de la récupération: {str(e)}"
        )