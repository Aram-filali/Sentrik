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
    Endpoint to upload a CSV or XLSX file for analysis.
    
    Validates:
    1. File presence
    2. File extension (.csv, .xlsx, .xls)
    3. File size (max 10MB)
    
    Returns a unique file_id for subsequent analysis.
    """
    
    try:
        # 1. Base Validation
        if not file:
            raise HTTPException(status_code=400, detail="No file provided")
        
        if not file.filename:
            raise HTTPException(status_code=400, detail="Missing filename")
        
        logger.info(f"Receiving file: {file.filename}")
        
        # 2. Extension Validation
        file_extension = Path(file.filename).suffix.lower()
        
        if file_extension not in ALLOWED_EXTENSIONS:
            logger.warning(f"Unsupported extension: {file_extension}")
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported format. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
            )
        
        # 3. Size Validation
        contents = await file.read()
        file_size = len(contents)
        
        if file_size == 0:
            raise HTTPException(status_code=400, detail="The file is empty")
        
        if file_size > MAX_FILE_SIZE:
            size_mb = file_size / (1024 * 1024)
            max_mb = MAX_FILE_SIZE / (1024 * 1024)
            logger.warning(f"File too large: {size_mb:.2f} MB")
            raise HTTPException(
                status_code=413,
                detail=f"File exceeds size limit ({size_mb:.2f} MB). Max: {max_mb} MB"
            )
        
        # 4. Generate Unique ID
        # We use UUID to prevent filename collisions and mask the original name for privacy.
        file_id = str(uuid.uuid4())
        safe_filename = f"{file_id}{file_extension}"
        file_path = UPLOAD_DIR / safe_filename
        
        # 5. Directory Verification
        try:
            file_path.parent.mkdir(parents=True, exist_ok=True)
        except Exception as mkdir_error:
            logger.error(f"Failed to create upload directory: {mkdir_error}")
            raise HTTPException(
                status_code=500,
                detail="Server configuration error: Upload directory not available."
            )
        
        # 6. Save File to Disk
        try:
            with open(file_path, "wb") as f:
                f.write(contents)
            
            logger.info(f"File saved successfully: {file_path}")
            
            if not file_path.exists():
                raise Exception("FileSystem write verification failed")
                
        except Exception as write_error:
            logger.error(f"Disk write error: {write_error}")
            raise HTTPException(
                status_code=500,
                detail="Failed to save file to server storage."
            )
        
        # 7. Return Response
        response = {
            "success": True,
            "file_id": file_id,
            "filename": file.filename,
            "size_mb": round(file_size / (1024 * 1024), 2),
            "message": "File uploaded and ready for analysis"
        }
        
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