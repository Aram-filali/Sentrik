from sqlalchemy import Column, String, Integer, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid

from app.core.database import Base


class Keyword(Base):
    __tablename__ = "keywords"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    analysis_id = Column(UUID(as_uuid=True), ForeignKey("analyses.id"), nullable=False)
    keyword = Column(String(100), nullable=False)
    frequency = Column(Integer, nullable=False)
    sentiment = Column(String(50), default="negative")
    
    analysis = relationship("Analysis", back_populates="keywords")