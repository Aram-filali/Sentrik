from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List
import uuid
import logging

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models import Analysis, User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["migration"])


class MigrationRequest(BaseModel):
    analysis_ids: List[str]


@router.post("/migrate-analyses")
async def migrate_anonymous_analyses(
    request: MigrationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Migrer des analyses anonymes vers le compte de l'utilisateur connecté
    """
    try:
        logger.info(f"🔄 Migration de {len(request.analysis_ids)} analyses pour user {current_user.id}")
        
        migrated_count = 0
        failed_ids = []
        
        for analysis_id_str in request.analysis_ids:
            try:
                # Convertir en UUID
                analysis_uuid = uuid.UUID(analysis_id_str)
                
                # Récupérer l'analyse
                analysis = db.query(Analysis).filter(
                    Analysis.id == analysis_uuid
                ).first()
                
                if not analysis:
                    logger.warning(f"⚠️ Analyse {analysis_id_str} non trouvée")
                    failed_ids.append(analysis_id_str)
                    continue
                
                # Vérifier que c'est bien une analyse anonyme
                if not analysis.is_anonymous:
                    logger.warning(f"⚠️ Analyse {analysis_id_str} n'est pas anonyme")
                    failed_ids.append(analysis_id_str)
                    continue
                
                # Vérifier que l'analyse n'est pas expirée
                from datetime import datetime
                if analysis.expires_at and analysis.expires_at < datetime.utcnow():
                    logger.warning(f"⚠️ Analyse {analysis_id_str} expirée")
                    failed_ids.append(analysis_id_str)
                    continue
                
                # Migrer l'analyse
                analysis.user_id = current_user.id
                analysis.is_anonymous = False
                analysis.expires_at = None  # Supprimer l'expiration
                
                migrated_count += 1
                logger.info(f"✅ Analyse {analysis_id_str} migrée")
                
            except ValueError:
                logger.error(f"❌ ID invalide: {analysis_id_str}")
                failed_ids.append(analysis_id_str)
            except Exception as e:
                logger.error(f"❌ Erreur migration {analysis_id_str}: {e}")
                failed_ids.append(analysis_id_str)
        
        # Commit des changements
        db.commit()
        
        logger.info(f"✅ Migration terminée: {migrated_count}/{len(request.analysis_ids)} analyses migrées")
        
        return {
            "success": True,
            "migrated_count": migrated_count,
            "total_requested": len(request.analysis_ids),
            "failed_ids": failed_ids
        }
        
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Erreur migration: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Erreur lors de la migration: {str(e)}"
        )