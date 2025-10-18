# app/models/__init__.py
from app.models.analysis import Analysis
from app.models.feedback import Feedback, SentimentEnum  # ← Ajoutez SentimentEnum ici
from app.models.keyword import Keyword

__all__ = ["Analysis", "Feedback", "Keyword", "SentimentEnum"]  # ← Et ici