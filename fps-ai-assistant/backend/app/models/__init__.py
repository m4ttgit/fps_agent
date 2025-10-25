"""
Database models for FPS AI Assistant
Enhanced with document processing and AI capabilities
"""

# Import base classes first to avoid circular imports
from .base import Base, TimestampMixin, UUIDMixin

# Import all models
from .user import User
from .ai_agent import AIAgent
from .ai_provider import AIProvider
from .ai_tool import AITool
from .agent_tool import AgentTool
from .document import Document, DocumentChunk, Fact, Project, Problem

__all__ = [
    "Base",
    "TimestampMixin",
    "UUIDMixin",
    "User",
    "AIAgent",
    "AIProvider",
    "AITool",
    "AgentTool",
    "Document",
    "DocumentChunk",
    "Fact",
    "Project",
    "Problem"
]