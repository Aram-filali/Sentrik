from sqlalchemy import Column, String, Integer, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from app.core.database import Base


class Analysis(Base):
    __tablename__ = "analyses"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    total_feedbacks = Column(Integer, nullable=False)
    positive_count = Column(Integer, default=0)
    negative_count = Column(Integer, default=0)
    neutral_count = Column(Integer, default=0)
    file_name = Column(String(255), nullable=False)
    
    feedbacks = relationship("Feedback", back_populates="analysis", cascade="all, delete-orphan")
    keywords = relationship("Keyword", back_populates="analysis", cascade="all, delete-orphan")