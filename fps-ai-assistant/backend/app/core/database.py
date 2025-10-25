"""
Async database configuration for FPS AI Assistant
Optimized for high concurrency and multi-user scalability
"""

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.pool import StaticPool, AsyncAdaptedQueuePool
from typing import AsyncGenerator
import logging
from datetime import datetime

from .config import settings

logger = logging.getLogger(__name__)

# Base class for all models with async support
class Base(DeclarativeBase):
    """Async-compatible base model class"""

    def __repr__(self) -> str:
        cols = [f"{col.name}={getattr(self, col.name)}" for col in self.__table__.columns]
        return f"{self.__class__.__name__}({', '.join(cols)})"

# Timestamp mixin for created_at and updated_at
class TimestampMixin:
    """Mixin for adding timestamp columns to models"""
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )

# UUID mixin for primary keys
class UUIDMixin:
    """Mixin for UUID primary key columns"""
    from sqlalchemy import String
    import uuid

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True
    )

# Create async engine with optimized settings for scalability
def create_engine():
    """Create async SQLAlchemy engine with optimized settings"""

    # Database URL validation and optimization
    database_url = settings.DATABASE_URL

    # Use asyncpg for PostgreSQL for better performance (with fallback)
    if database_url.startswith("postgresql://"):
        try:
            # Try to use asyncpg if available
            import asyncpg
            database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
        except ImportError:
            # Fallback to psycopg2 if asyncpg not available
            database_url = database_url.replace("postgresql://", "postgresql+psycopg2://", 1)

    # Base engine configuration
    engine_config = {
        # Performance optimizations
        "echo": settings.DEBUG_SQL,                     # SQL query logging
        "future": True,                                 # SQLAlchemy 2.0 style
    }

    # PostgreSQL-specific configuration
    if database_url.startswith("postgresql"):
        # Use asyncpg for PostgreSQL for better performance (with fallback)
        try:
            import asyncpg
            database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
        except ImportError:
            # Fallback to psycopg2 if asyncpg not available
            database_url = database_url.replace("postgresql://", "postgresql+psycopg2://", 1)

        # PostgreSQL-specific optimizations
        engine_config.update({
            # Connection pool settings for scalability
            "pool_size": settings.DB_POOL_SIZE,              # Base pool size
            "max_overflow": settings.DB_MAX_OVERFLOW,        # Additional connections
            "pool_timeout": settings.DB_POOL_TIMEOUT,        # Connection timeout
            "pool_recycle": settings.DB_POOL_RECYCLE,        # Connection recycle time
            "pool_pre_ping": True,                          # Validate connections
            "poolclass": AsyncAdaptedQueuePool,             # Optimized pool class

            # Connection arguments for better performance
            "connect_args": {
                "server_settings": {
                    "application_name": "fps_ai_assistant",
                    "jit": "off" if settings.ENVIRONMENT == "development" else "on"
                }
            }
        })

    # SQLite-specific configuration
    elif database_url.startswith("sqlite"):
        # Use aiosqlite for SQLite async support
        try:
            import aiosqlite
            database_url = database_url.replace("sqlite://", "sqlite+aiosqlite://", 1)
        except ImportError:
            # Fallback to regular sqlite if aiosqlite not available
            logger.warning("aiosqlite not available, using synchronous SQLite")

        # SQLite-specific configuration (no connection pooling)
        engine_config.update({
            "poolclass": StaticPool,
            "connect_args": {"check_same_thread": False}
        })

    try:
        engine = create_async_engine(database_url, **engine_config)
        logger.info(f"Database engine created successfully for {settings.ENVIRONMENT}")
        return engine

    except Exception as e:
        logger.error(f"Failed to create database engine: {e}")
        raise

# Create the engine instance
engine = create_engine()

# Create async session factory
async def create_async_session() -> async_sessionmaker[AsyncSession]:
    """Create async session factory with optimized settings"""
    return async_sessionmaker(
        engine,
        class_=AsyncSession,
        expire_on_commit=False,     # Prevent expired objects
        autocommit=False,           # Manual transaction control
        autoflush=False,            # Prevent accidental flushes
    )

# Create session factory instance
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

# Dependency for FastAPI routes
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    Dependency for database sessions in FastAPI routes
    Handles session lifecycle and error recovery
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            # Commit successful transactions
            await session.commit()
        except Exception as e:
            logger.error(f"Database session error: {e}")
            await session.rollback()
            raise
        finally:
            # Always close the session
            await session.close()

# Database health check function
async def check_database_health() -> dict:
    """Check database connectivity and performance"""
    start_time = datetime.utcnow()

    try:
        async with AsyncSessionLocal() as session:
            # Simple health check query
            from sqlalchemy import text
            result = await session.execute(text("SELECT 1 as health_check"))
            health_value = result.scalar()

            # Performance check - measure query time
            query_start = datetime.utcnow()
            await session.execute(text("SELECT COUNT(*) FROM sqlite_master"))
            query_time = (datetime.utcnow() - query_start).total_seconds()

        response_time = (datetime.utcnow() - start_time).total_seconds()

        return {
            "status": "healthy",
            "response_time": response_time,
            "query_time": query_time,
            "health_check": health_value,
            "pool_size": engine.pool.size(),
            "checked_at": start_time.isoformat()
        }

    except Exception as e:
        response_time = (datetime.utcnow() - start_time).total_seconds()
        logger.error(f"Database health check failed: {e}")

        return {
            "status": "unhealthy",
            "response_time": response_time,
            "error": str(e),
            "checked_at": start_time.isoformat()
        }

# Connection pool monitoring
async def get_pool_status() -> dict:
    """Get database connection pool statistics"""
    pool = engine.pool

    # Handle different pool types
    if hasattr(pool, 'size'):
        # PostgreSQL connection pool
        return {
            "pool_size": pool.size(),
            "checked_in": pool.checkedin(),
            "checked_out": pool.checkedout(),
            "invalid": pool.invalid(),
            "total_connections": pool.size() + pool.checkedout(),
            "available_connections": pool.checkedin(),
            "pool_timeout": settings.DB_POOL_TIMEOUT,
            "max_overflow": settings.DB_MAX_OVERFLOW
        }
    else:
        # SQLite or other pool types
        return {
            "pool_type": type(pool).__name__,
            "pool_timeout": settings.DB_POOL_TIMEOUT,
            "note": "Connection pool metrics not available for this pool type"
        }

# Utility function for bulk operations
async def execute_bulk_operation(operation_func, items: list, batch_size: int = 100):
    """
    Execute bulk operations efficiently with batching
    Useful for processing large datasets
    """
    results = []

    for i in range(0, len(items), batch_size):
        batch = items[i:i + batch_size]

        async with AsyncSessionLocal() as session:
            try:
                batch_results = await operation_func(session, batch)
                results.extend(batch_results)
                await session.commit()
            except Exception as e:
                logger.error(f"Bulk operation failed for batch {i//batch_size}: {e}")
                await session.rollback()
                raise

    return results

# Database initialization for development
async def init_db():
    """Initialize database with tables and seed data"""
    try:
        # Import all models to ensure they are registered
        from ..models import User, AIAgent, AIProvider, AITool, AgentTool, Document, DocumentChunk, Fact, Project, Problem

        # Create all tables
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        logger.info("Database initialized successfully")

    except Exception as e:
        logger.error(f"Database initialization failed: {e}")
        raise

# Cleanup function for application shutdown
async def close_db_connections():
    """Properly close all database connections"""
    try:
        await engine.dispose()
        logger.info("Database connections closed successfully")
    except Exception as e:
        logger.error(f"Error closing database connections: {e}")

# Export essential components
__all__ = [
    "Base",
    "TimestampMixin",
    "UUIDMixin",
    "engine",
    "AsyncSessionLocal",
    "get_db",
    "check_database_health",
    "get_pool_status",
    "execute_bulk_operation",
    "init_db",
    "close_db_connections"
]