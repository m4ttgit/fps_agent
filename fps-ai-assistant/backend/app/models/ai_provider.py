from sqlalchemy import Column, String, Text, JSON, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from ..core.database import Base

class AIProvider(Base):
    __tablename__ = "ai_providers"

    id = Column(String, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    base_url = Column(String(500), nullable=False)
    api_key_encrypted = Column(Text, nullable=False)
    models = Column(JSON, default=list)  # Available models
    rate_limits = Column(JSON, default=dict)
    status = Column(String(50), default="active")
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    agents = relationship("AIAgent", back_populates="provider")