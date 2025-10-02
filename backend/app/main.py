from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI (
    title="FeedbackIQ API",
    description="AI-powered customer feedback analysis",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {
        "message": "Bienvenue sur FeedbackIQ API",
        "status": " is running",
        "version":"1.0.0"
    }

@app.get("/health")
def health_check():
    return {
        "status": " is healthy",
        "database": "not connected yet"
    }
