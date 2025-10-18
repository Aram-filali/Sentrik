from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
import os
import uuid
from pathlib import Path
import logging

# Configuration du logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Créer le router
router = APIRouter(prefix="/api", tags=["upload"])

# Configuration - Chemin relatif depuis la racine du projet
BASE_DIR = Path(__file__).resolve().parent.parent.parent  # backend/
UPLOAD_DIR = BASE_DIR / "uploads"

# S'assurer que le dossier uploads existe
try:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    logger.info(f"📁 Dossier uploads créé/vérifié: {UPLOAD_DIR}")
except Exception as e:
    logger.error(f"❌ Erreur création dossier uploads: {e}")

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """
    Endpoint pour uploader un fichier CSV ou XLSX
    
    Args:
        file: Fichier uploadé (CSV ou XLSX)
        
    Returns:
        JSON avec:
            - file_id: ID unique du fichier
            - filename: Nom original du fichier
            - size: Taille en bytes
            - message: Message de succès
    """
    
    try:
        # ==========================================
        # 1. VALIDATION DE BASE
        # ==========================================
        
        if not file:
            raise HTTPException(status_code=400, detail="Aucun fichier fourni")
        
        if not file.filename:
            raise HTTPException(status_code=400, detail="Nom de fichier manquant")
        
        logger.info(f"📥 Réception du fichier: {file.filename}")
        
        
        # ==========================================
        # 2. VALIDATION DE L'EXTENSION
        # ==========================================
        
        file_extension = Path(file.filename).suffix.lower()
        
        if file_extension not in ALLOWED_EXTENSIONS:
            logger.warning(f"⚠️ Extension non autorisée: {file_extension}")
            raise HTTPException(
                status_code=400,
                detail=f"Format non supporté. Utilisez: {', '.join(ALLOWED_EXTENSIONS)}"
            )
        
        logger.info(f"✅ Extension validée: {file_extension}")
        
        
        # ==========================================
        # 3. VALIDATION DE LA TAILLE
        # ==========================================
        
        # Lire le contenu du fichier
        contents = await file.read()
        file_size = len(contents)
        
        if file_size == 0:
            raise HTTPException(status_code=400, detail="Le fichier est vide")
        
        if file_size > MAX_FILE_SIZE:
            size_mb = file_size / (1024 * 1024)
            max_mb = MAX_FILE_SIZE / (1024 * 1024)
            logger.warning(f"⚠️ Fichier trop volumineux: {size_mb:.2f} MB")
            raise HTTPException(
                status_code=413,
                detail=f"Fichier trop volumineux ({size_mb:.2f} MB). Maximum: {max_mb} MB"
            )
        
        logger.info(f"✅ Taille validée: {file_size / 1024:.2f} KB")
        
        
        # ==========================================
        # 4. GÉNÉRATION D'UN ID UNIQUE
        # ==========================================
        
        file_id = str(uuid.uuid4())
        
        # Nom de fichier sécurisé: {uuid}{extension}
        safe_filename = f"{file_id}{file_extension}"
        file_path = UPLOAD_DIR / safe_filename
        
        logger.info(f"🆔 ID généré: {file_id}")
        logger.info(f"📂 Chemin de sauvegarde: {file_path}")
        
        
        # ==========================================
        # 5. VÉRIFICATION ET CRÉATION DU DOSSIER
        # ==========================================
        
        # Double vérification: créer le dossier parent si nécessaire
        try:
            file_path.parent.mkdir(parents=True, exist_ok=True)
            logger.info(f"📁 Dossier parent vérifié: {file_path.parent}")
        except Exception as mkdir_error:
            logger.error(f"❌ Erreur création dossier: {mkdir_error}")
            raise HTTPException(
                status_code=500,
                detail=f"Impossible de créer le dossier de destination: {str(mkdir_error)}"
            )
        
        
        # ==========================================
        # 6. SAUVEGARDE DU FICHIER
        # ==========================================
        
        try:
            # Écrire le fichier sur le disque
            with open(file_path, "wb") as f:
                f.write(contents)
            
            logger.info(f"💾 Fichier sauvegardé: {file_path}")
            
            # Vérifier que le fichier existe bien
            if not file_path.exists():
                raise Exception("Le fichier n'a pas été sauvegardé correctement")
                
        except Exception as write_error:
            logger.error(f"❌ Erreur écriture fichier: {write_error}")
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la sauvegarde du fichier: {str(write_error)}"
            )
        
        
        # ==========================================
        # 7. RETOUR DE LA RÉPONSE
        # ==========================================
        
        response = {
            "success": True,
            "file_id": file_id,
            "filename": file.filename,
            "size": file_size,
            "size_mb": round(file_size / (1024 * 1024), 2),
            "extension": file_extension,
            "message": "Fichier uploadé avec succès"
        }
        
        logger.info(f"✅ Upload réussi pour {file.filename}")
        
        return JSONResponse(content=response, status_code=200)
    
    
    except HTTPException as he:
        # Erreurs HTTP déjà gérées (400, 413, etc.)
        logger.error(f"❌ Erreur HTTP: {he.detail}")
        raise he
    
    except Exception as e:
        # Erreurs inattendues
        logger.error(f"❌ Erreur inattendue: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Erreur serveur lors de l'upload: {str(e)}"
        )


@router.get("/upload/{file_id}")
async def get_file_info(file_id: str):
    """
    Récupérer les informations d'un fichier uploadé
    
    Args:
        file_id: ID du fichier
        
    Returns:
        JSON avec les infos du fichier
    """
    
    try:
        # Chercher le fichier
        matching_files = list(UPLOAD_DIR.glob(f"{file_id}.*"))
        
        if not matching_files:
            raise HTTPException(status_code=404, detail="Fichier non trouvé")
        
        file_path = matching_files[0]
        file_size = file_path.stat().st_size
        
        return {
            "file_id": file_id,
            "filename": file_path.name,
            "size": file_size,
            "exists": True
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/upload/{file_id}")
async def delete_file(file_id: str):
    """
    Supprimer un fichier uploadé
    
    Args:
        file_id: ID du fichier à supprimer
        
    Returns:
        Message de confirmation
    """
    
    try:
        # Chercher le fichier
        matching_files = list(UPLOAD_DIR.glob(f"{file_id}.*"))
        
        if not matching_files:
            raise HTTPException(status_code=404, detail="Fichier non trouvé")
        
        file_path = matching_files[0]
        file_path.unlink()  # Supprimer le fichier
        
        logger.info(f"🗑️ Fichier supprimé: {file_id}")
        
        return {
            "success": True,
            "message": "Fichier supprimé avec succès",
            "file_id": file_id
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))