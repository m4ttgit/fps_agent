from sqlalchemy import Column, String, JSON, ForeignKey
from sqlalchemy.orm import relationship
from ..core.database import Base

class AgentTool(Base):
    __tablename__ = "agent_tools"

    agent_id = Column(String, ForeignKey("ai_agents.id"), primary_key=True)
    tool_id = Column(String, ForeignKey("ai_tools.id"), primary_key=True)
    configuration = Column(JSON, default=dict)  # Tool-specific settings

    # Relationships
    agent = relationship("AIAgent", back_populates="tools")
    tool = relationship("AITool", back_populates="agent_tools")