from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import sys
from pathlib import Path 

from app.core.database import engine ,Base
from app.models import Analysis, Feedback, Keyword

from app.services.sentiment_analyzer import SentimentAnalyzer
from app.services.sentiment_analyzer import get_sentiment_analyzer

from app.routes.upload import router as upload_router
from app.routes.analyze import router as analyze_router

# Ajouter le dossier parent au path Python
sys.path.append(str(Path(__file__).parent.parent))

# Créer l'application FastAPI
app = FastAPI (
    title="Sentrik API",
    description="AI-powered customer feedback analysis",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload_router)
app.include_router(analyze_router)

ai_model= None

@app.on_event("startup")
async def startup_event():
    global ai_model
    print("Initialisation de la base de données")
    Base.metadata.create_all(bind=engine)
    print("Base de données prête")

    print("Chargement du model IA")
    ai_model= get_sentiment_analyzer()
    print("Modele IA prêt")


@app.get("/")
def read_root():
    return {
        "message": "Bienvenue sur FeedbackIQ API",
        "status": " is running",
        "version":"1.0.0",
        "documentation": "/docs",
        "endpoints": {
            "health": "/health",
            "upload": "/api/upload",
            "analyze": "/api/analyze/{file_id}",
            "test_sentiment": "/test-sentiment"
        }
    }

@app.get("/health")
def health_check():
    health_status = {

        "status": " is healthy",
        "api":"operational",
        "version": "1.0.0"
    }

    try:
        from app.core.database import engine
        connection= engine.connect()
        connection.close()
        health_status["database"]= "connected"
    except Exception as e:
        health_status["database"]= f"error: {str(e)}"

    if ai_model is not None:
        health_status["ai_model"]= "loaded"
    else:
        health_status["ai_model"]="not loaded"

    try:
        import pandas 
        health_status["pandas"] = "ok"
    except ImportError:
        health_status["pandas"]= "error"
        
    try:
        import transformers
        health_status["transformers"] = "ok"
    except ImportError:
        health_status["transformers"] = "error"

    try:
        import sqlalchemy
        health_status["sqlalchemy"] = "ok"
    except ImportError:
        health_status["sqlalchemy"] = "error"

    return health_status

@app.get("/test")
def test_route():
    #Route de test basique
    return {
        "message": "Test endpoint working",
        "timestamp": "2025-10-07"
    }

@app.post("/test-ai")
def test_ai_endpoint(text: str):
    #Route de test pour l'analyse de sentiment
    if ai_model is None:
        return {"error": "Modèle IA non chargé"}
    
    result = ai_model.analyze(text)
    return result

analyzer = SentimentAnalyzer()

@app.post("/test-sentiment")
def test_sentiment(text: str):
    result= analyzer.analyze_sentiment(text)
    return result

