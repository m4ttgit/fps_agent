from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from ..core.database import Base

class AIAgent(Base):
    __tablename__ = "ai_agents"

    id = Column(String, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    system_prompt = Column(Text, nullable=False)
    model_id = Column(String(255), nullable=False)
    provider_id = Column(String, ForeignKey("ai_providers.id"), nullable=False)
    settings = Column(JSON, default=dict)
    capabilities = Column(JSON, default=list)
    is_active = Column(Boolean, default=True)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    provider = relationship("AIProvider", back_populates="agents")
    creator = relationship("User", back_populates="agents")
    tools = relationship("AgentTool", back_populates="agent")