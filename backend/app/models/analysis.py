from sqlalchemy import Column, String, Integer, DateTime, ForeignKey,Boolean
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
    
    #Relation avec User
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    is_anonymous = Column(Boolean, default=False) 
    expires_at = Column(DateTime, nullable=True) 
    user = relationship("User", back_populates="analyses")

    
    feedbacks = relationship("Feedback", back_populates="analysis", cascade="all, delete-orphan")
    keywords = relationship("Keyword", back_populates="analysis", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Analysis {self.file_name} - {self.total_feedbacks} feedbacks>"