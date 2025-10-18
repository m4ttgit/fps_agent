from sqlalchemy import Column, String, Text, JSON, Boolean, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from ..core.database import Base

class AITool(Base):
    __tablename__ = "ai_tools"

    id = Column(String, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    category = Column(String(100), nullable=False)
    tool_schema = Column(JSON, nullable=False)  # Tool parameters schema
    implementation = Column(Text, nullable=False)  # Tool execution code
    is_enabled = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    agent_tools = relationship("AgentTool", back_populates="tool")