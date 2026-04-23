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
from app.routes.history import router as history_router
from app.routes.login_register import router as auth_router
from app.routes.migration_analyze import router as migration_router

# Ajouter le dossier parent au path Python
sys.path.append(str(Path(__file__).parent.parent))

# FastAPI initialization
app = FastAPI(
    title="Sentrik API",
    description="AI-powered customer feedback analysis engine",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration for Frontend-Backend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(upload_router)
app.include_router(analyze_router)
app.include_router(history_router)
app.include_router(auth_router)
app.include_router(migration_router)

ai_model = None

@app.on_event("startup")
async def startup_event():
    """
    Actions performed when the server starts:
    1. Initialize database tables
    2. Warm up the AI model
    """
    global ai_model
    print("--- Initializing Database ---")
    Base.metadata.create_all(bind=engine)
    
    print("--- Loading AI Sentiment Model ---")
    ai_model = get_sentiment_analyzer()
    print("--- API is Ready ---")

@app.get("/")
def read_root():
    """Root endpoint providing basic API information."""
    return {
        "project": "Sentrik",
        "status": "online",
        "version": "1.0.0",
        "docs": "/docs"
    }

@app.get("/health")
def health_check():
    """
    Health check endpoint to monitor the API, Database, and AI model status.
    Useful for container health checks and monitoring.
    """
    health_status = {
        "status": "healthy",
        "api": "operational",
        "version": "1.0.0"
    }

    # Check Database connection
    try:
        from app.core.database import engine
        with engine.connect() as connection:
            health_status["database"] = "connected"
    except Exception as e:
        health_status["database"] = f"error: {str(e)}"

    # Check AI Model state
    health_status["ai_model"] = "loaded" if ai_model is not None else "not_loaded"

    # Verify key dependencies
    dependencies = ["pandas", "transformers", "sqlalchemy"]
    for dep in dependencies:
        try:
            __import__(dep)
            health_status[dep] = "ok"
        except ImportError:
            health_status[dep] = "error"

    return health_status

analyzer = SentimentAnalyzer()

@app.post("/test-sentiment")
def test_sentiment(text: str):
    """Debug endpoint to test sentiment analysis directly via Swagger/Postman."""
    return analyzer.analyze_sentiment(text)
