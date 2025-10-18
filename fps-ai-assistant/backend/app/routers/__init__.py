"""
API routers for FPS AI Assistant
"""

from .auth import router as auth_router
from .health import router as health_router
from .solutions import router as solutions_router
from .agents import router as agents_router
from .tools import router as tools_router

__all__ = ["auth_router", "health_router", "solutions_router", "agents_router", "tools_router"]