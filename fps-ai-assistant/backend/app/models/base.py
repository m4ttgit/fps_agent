"""
Base database models and mixins for FPS AI Assistant
Provides common functionality for all database models
"""

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.pool import StaticPool, AsyncAdaptedQueuePool
from typing import AsyncGenerator
import logging
from datetime import datetime

logger = logging.getLogger(__name__)


class Base(DeclarativeBase):
    """Async-compatible base model class"""

    def __repr__(self) -> str:
        cols = [f"{col.name}={getattr(self, col.name)}" for col in self.__table__.columns]
        return f"{self.__class__.__name__}({', '.join(cols)})"


class TimestampMixin:
    """Mixin for adding timestamp columns to models"""
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )


class UUIDMixin:
    """Mixin for UUID primary key columns"""
    from sqlalchemy import String
    import uuid

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
        nullable=False
    )
