from sqlalchemy import Column, String, Float, Integer, DateTime, ForeignKey, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid
import enum

from app.core.database import Base


class SentimentEnum(str, enum.Enum):
    POSITIVE = "positive"
    NEGATIVE = "negative"
    NEUTRAL = "neutral"


class Feedback(Base):
    __tablename__ = "feedbacks"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    analysis_id = Column(UUID(as_uuid=True), ForeignKey("analyses.id"), nullable=False)
    text = Column(String, nullable=False)
    sentiment = Column(Enum(SentimentEnum, name="sentiment_enum", values_callable=lambda x: [e.value for e in x]), nullable=False)
    score = Column(Float)
    confidence = Column(Float, nullable=False)
    stars = Column(Integer)
    date = Column(DateTime, nullable=True)
    
    analysis = relationship("Analysis", back_populates="feedbacks")