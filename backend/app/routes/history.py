from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
import logging

from app.core.database import SessionLocal
from app.models import Analysis
from app.models.user import User
from app.core.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["history"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/history")
async def get_analysis_history(
    limit: int = 20,
    offset: int = 0,
    current_user: User = Depends(get_current_user),  # 🔒 PROTECTION
    db: Session = Depends(get_db)
):
    """
    Récupère la liste des analyses de l'utilisateur connecté uniquement
    
    🔒 Route protégée: nécessite un token JWT valide
    """
    try:
        logger.info(f"📊 Récupération historique pour user {current_user.email} (limit={limit}, offset={offset})")
        
        # 🔍 DEBUG: Afficher toutes les analyses
        all_analyses = db.query(Analysis).all()
        logger.info(f"🔍 DEBUG - Total analyses en DB: {len(all_analyses)}")
        for a in all_analyses:
            logger.info(f"   - {a.file_name}: user_id={a.user_id} | current_user.id={current_user.id} | match={a.user_id == current_user.id}")
        logger.info(f"🔍 DEBUG - Current user ID: {current_user.id}")
        logger.info(f"🔍 DEBUG - Current user email: {current_user.email}")
        
        # Compter le total d'analyses DE L'UTILISATEUR
        total_count = db.query(Analysis)\
            .filter(Analysis.user_id == current_user.id)\
            .count()
        
        logger.info(f"📈 Total analyses pour {current_user.email}: {total_count}")
        
        # Récupérer les analyses DE L'UTILISATEUR paginées
        analyses = db.query(Analysis)\
            .filter(Analysis.user_id == current_user.id)\
            .order_by(Analysis.created_at.desc())\
            .limit(limit)\
            .offset(offset)\
            .all()
        
        logger.info(f"✅ {len(analyses)} analyses récupérées")
        
        return {
            "success": True,
            "total": total_count,
            "count": len(analyses),
            "limit": limit,
            "offset": offset,
            "user": {
                "email": current_user.email,
                "company_name": current_user.company_name
            },
            "analyses": [
                {
                    "id": str(analysis.id),
                    "filename": analysis.file_name,
                    "total_reviews": analysis.total_feedbacks,
                    "positive_count": analysis.positive_count,
                    "negative_count": analysis.negative_count,
                    "neutral_count": analysis.neutral_count,
                    # ✅ AJOUT: Calcul de avg_sentiment
                    "avg_sentiment": round(
                        (
                            (analysis.positive_count * 1.0) + 
                            (analysis.neutral_count * 0.5) + 
                            (analysis.negative_count * 0.0)
                        ) / analysis.total_feedbacks if analysis.total_feedbacks > 0 else 0.5,
                        2
                    ),
                    "positive_percentage": round(
                        (analysis.positive_count / analysis.total_feedbacks * 100) 
                        if analysis.total_feedbacks > 0 else 0, 
                        1
                    ),
                    "negative_percentage": round(
                        (analysis.negative_count / analysis.total_feedbacks * 100) 
                        if analysis.total_feedbacks > 0 else 0, 
                        1
                    ),
                    "neutral_percentage": round(
                        (analysis.neutral_count / analysis.total_feedbacks * 100) 
                        if analysis.total_feedbacks > 0 else 0, 
                        1
                    ),
                    "created_at": analysis.created_at.isoformat(),
                    "upload_date": analysis.created_at.strftime("%d/%m/%Y à %H:%M")
                }
                for analysis in analyses
            ]
        }
    
    except Exception as e:
        logger.error(f"❌ Erreur récupération historique: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Erreur lors de la récupération de l'historique: {str(e)}"
        )


@router.delete("/history/{analysis_id}")
async def delete_analysis(
    analysis_id: str,
    current_user: User = Depends(get_current_user),  # 🔒 PROTECTION
    db: Session = Depends(get_db)
):
    """
    Supprime une analyse (uniquement si elle appartient à l'utilisateur)
    
    🔒 Route protégée: nécessite un token JWT valide
    """
    try:
        import uuid
        
        logger.info(f"🗑️ Tentative de suppression de l'analyse: {analysis_id} par {current_user.email}")
        
        # Convertir en UUID
        try:
            analysis_uuid = uuid.UUID(analysis_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="ID invalide")
        
        # Trouver l'analyse ET vérifier qu'elle appartient à l'utilisateur
        analysis = db.query(Analysis)\
            .filter(
                Analysis.id == analysis_uuid,
                Analysis.user_id == current_user.id  # 🔒 SÉCURITÉ
            )\
            .first()
        
        if not analysis:
            raise HTTPException(
                status_code=404, 
                detail="Analyse non trouvée ou vous n'avez pas les permissions"
            )
        
        # Supprimer (CASCADE supprimera automatiquement feedbacks et keywords)
        filename = analysis.file_name
        db.delete(analysis)
        db.commit()
        
        logger.info(f"✅ Analyse '{filename}' supprimée avec succès par {current_user.email}")
        
        return {
            "success": True,
            "message": f"Analyse '{filename}' supprimée avec succès",
            "deleted_id": analysis_id
        }
    
    except HTTPException:
        raise
    
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Erreur suppression: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Erreur lors de la suppression: {str(e)}"
        )