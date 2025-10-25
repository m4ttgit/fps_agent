"""
API routers for FPS AI Assistant
Enhanced with document processing and configuration management
"""

from .auth import router as auth_router
from .health import router as health_router
from .solutions import router as solutions_router
from .agents import router as agents_router
from .tools import router as tools_router
from .documents import router as documents_router
from .config import router as config_router
from .problems import router as problems_router

__all__ = [
    "auth_router",
    "health_router",
    "solutions_router",
    "agents_router",
    "tools_router",
    "documents_router",
    "config_router",
    "problems_router"
]