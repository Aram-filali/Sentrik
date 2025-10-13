from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import enum

from app.core.database import Base


# Enum pour les sentiments
class SentimentEnum(str, enum.Enum):
    POSITIVE = "positive"
    NEGATIVE = "negative"
    NEUTRAL = "neutral"


# Table principale : Analyses
class Analysis(Base):
    __tablename__ = "analyses"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    total_feedbacks = Column(Integer, nullable=False)
    positive_count = Column(Integer, default=0)
    negative_count = Column(Integer, default=0)
    neutral_count = Column(Integer, default=0)
    file_name = Column(String(255), nullable=False)
    
    # Relations (un analysis a plusieurs feedbacks et keywords)
    feedbacks = relationship("Feedback", back_populates="analysis", cascade="all, delete-orphan")
    keywords = relationship("Keyword", back_populates="analysis", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Analysis {self.id} - {self.file_name}>"


# Table : Feedbacks (avis individuels)
class Feedback(Base):
    __tablename__ = "feedbacks"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    analysis_id = Column(UUID(as_uuid=True), ForeignKey("analyses.id"), nullable=False)
    text = Column(String, nullable=False)
    #error resolu ici: error de pas enregistrement dans la base
    sentiment = Column(Enum(SentimentEnum, name="sentiment_enum", values_callable=lambda x: [e.value for e in x]), nullable=False)
    score = Column(Float)
    confidence = Column(Float, nullable=False)
    stars = Column(Integer)
    date = Column(DateTime, nullable=True)
    
    # Relation inverse
    analysis = relationship("Analysis", back_populates="feedbacks")
    
    def __repr__(self):
        return f"<Feedback {self.id} - {self.sentiment.value}>"


# Table : Keywords (mots-clés problématiques)
class Keyword(Base):
    __tablename__ = "keywords"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    analysis_id = Column(UUID(as_uuid=True), ForeignKey("analyses.id"), nullable=False)
    keyword = Column(String(100), nullable=False)
    frequency = Column(Integer, nullable=False)
    sentiment = Column(String(50), default="negative")
    
    # Relation inverse
    analysis = relationship("Analysis", back_populates="keywords")
    
    def __repr__(self):
        return f"<Keyword {self.keyword} - {self.frequency}>"