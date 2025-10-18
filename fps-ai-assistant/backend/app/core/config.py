"""
Core configuration settings for FPS AI Assistant
Optimized for scalability, performance, and multi-user support
"""

import os
from typing import List, Optional
from pydantic import BaseModel, validator
from pydantic_settings import BaseSettings
import secrets

class Settings(BaseSettings):
    """Application settings with validation and type safety"""

    # Application settings
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    DEBUG: bool = os.getenv("DEBUG", "false").lower() == "true"
    API_BASE_URL: str = os.getenv("API_BASE_URL", "http://localhost:8000")
    SECRET_KEY: str = os.getenv("SECRET_KEY", secrets.token_urlsafe(32))
    ALLOWED_HOSTS: List[str] = ["*"]

    # Security settings
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", secrets.token_urlsafe(32))
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_HOURS: int = 24
    ENCRYPTION_KEY: str = os.getenv("ENCRYPTION_KEY", secrets.token_hex(32))

    # CORS settings for multi-user access
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",    # Next.js development
        "http://localhost:3001",    # Alternative dev port
        "https://fps-ai-assistant.vercel.app",  # Production frontend
    ]

    # Additional CORS origins from environment
    @validator("CORS_ORIGINS", pre=True)
    def assemble_cors_origins(cls, v):
        if isinstance(v, str):
            return [i.strip() for i in v.split(",")]
        return v

    # Database settings for scalability
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql+asyncpg://fps_user:fps_password@localhost:5432/fps_ai_assistant"
    )

    # Connection pool settings for high concurrency
    DB_POOL_SIZE: int = int(os.getenv("DB_POOL_SIZE", "20"))
    DB_MAX_OVERFLOW: int = int(os.getenv("DB_MAX_OVERFLOW", "30"))
    DB_POOL_TIMEOUT: int = int(os.getenv("DB_POOL_TIMEOUT", "30"))
    DB_POOL_RECYCLE: int = int(os.getenv("DB_POOL_RECYCLE", "3600"))

    # Redis cache settings for performance
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    CACHE_TTL: int = int(os.getenv("CACHE_TTL", "3600"))  # 1 hour default

    # AI Provider settings
    OPENROUTER_API_KEY: Optional[str] = os.getenv("OPENROUTER_API_KEY")
    OPENAI_API_KEY: Optional[str] = os.getenv("OPENAI_API_KEY")
    ANTHROPIC_API_KEY: Optional[str] = os.getenv("ANTHROPIC_API_KEY")
    GOOGLE_AI_API_KEY: Optional[str] = os.getenv("GOOGLE_AI_API_KEY")

    # Rate limiting for AI services
    OPENROUTER_RATE_LIMIT: int = int(os.getenv("OPENROUTER_RATE_LIMIT", "60"))
    OPENAI_RATE_LIMIT: int = int(os.getenv("OPENAI_RATE_LIMIT", "60"))
    ANTHROPIC_RATE_LIMIT: int = int(os.getenv("ANTHROPIC_RATE_LIMIT", "60"))

    # File upload settings
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "./uploads")
    MAX_FILE_SIZE: int = int(os.getenv("MAX_FILE_SIZE", "10485760"))  # 10MB
    ALLOWED_FILE_TYPES: List[str] = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp"
    ]

    # Performance settings
    MAX_WORKERS: int = int(os.getenv("MAX_WORKERS", "4"))
    WORKERS_PER_CORE: int = int(os.getenv("WORKERS_PER_CORE", "1"))
    MAX_REQUESTS_PER_WORKER: int = int(os.getenv("MAX_REQUESTS_PER_WORKER", "1000"))

    # Background job settings
    CELERY_BROKER_URL: str = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0")
    CELERY_RESULT_BACKEND: str = os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/0")

    # Logging configuration
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
    LOG_FORMAT: str = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    ENABLE_REQUEST_LOGGING: bool = os.getenv("ENABLE_REQUEST_LOGGING", "true").lower() == "true"

    # Authentication settings
    GOOGLE_CLIENT_ID: Optional[str] = os.getenv("GOOGLE_CLIENT_ID")
    GOOGLE_CLIENT_SECRET: Optional[str] = os.getenv("GOOGLE_CLIENT_SECRET")

    # User limits for scalability
    MAX_AGENTS_PER_USER: int = int(os.getenv("MAX_AGENTS_PER_USER", "10"))
    MAX_PROJECTS_PER_USER: int = int(os.getenv("MAX_PROJECTS_PER_USER", "100"))
    MAX_DOCUMENTS_PER_PROJECT: int = int(os.getenv("MAX_DOCUMENTS_PER_PROJECT", "50"))

    # Tool execution settings
    TOOL_EXECUTION_TIMEOUT: int = int(os.getenv("TOOL_EXECUTION_TIMEOUT", "30"))
    MAX_TOOL_EXECUTION_TIME: int = int(os.getenv("MAX_TOOL_EXECUTION_TIME", "60"))
    ENABLE_TOOL_SANDBOX: bool = os.getenv("ENABLE_TOOL_SANDBOX", "true").lower() == "true"

    # Monitoring and health checks
    HEALTH_CHECK_INTERVAL: int = int(os.getenv("HEALTH_CHECK_INTERVAL", "30"))
    METRICS_COLLECTION_ENABLED: bool = os.getenv("METRICS_COLLECTION_ENABLED", "true").lower() == "true"

    # Pagination defaults
    DEFAULT_PAGE_SIZE: int = int(os.getenv("DEFAULT_PAGE_SIZE", "50"))
    MAX_PAGE_SIZE: int = int(os.getenv("MAX_PAGE_SIZE", "1000"))

    # API settings
    API_REQUEST_TIMEOUT: int = int(os.getenv("API_REQUEST_TIMEOUT", "30"))
    MAX_CONCURRENT_REQUESTS: int = int(os.getenv("MAX_CONCURRENT_REQUESTS", "100"))

    # Development settings
    HOT_RELOAD: bool = os.getenv("HOT_RELOAD", "false").lower() == "true"
    DEBUG_SQL: bool = os.getenv("DEBUG_SQL", "false").lower() == "true"

    class Config:
        """Pydantic configuration"""
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True

    def __init__(self, **kwargs):
        super().__init__(**kwargs)

        # Validate critical settings based on environment
        if self.ENVIRONMENT == "production":
            self._validate_production_settings()
        elif self.ENVIRONMENT == "development":
            self._validate_development_settings()

    def _validate_production_settings(self):
        """Validate settings for production environment"""
        required_settings = [
            "SECRET_KEY", "JWT_SECRET_KEY", "DATABASE_URL",
            "REDIS_URL", "ENCRYPTION_KEY"
        ]

        missing_settings = []
        for setting in required_settings:
            value = getattr(self, setting)
            if not value or (isinstance(value, str) and value.startswith("your-")):
                missing_settings.append(setting)

        if missing_settings:
            raise ValueError(f"Missing required production settings: {missing_settings}")

        # Production-specific validations
        if self.DEBUG:
            import warnings
            warnings.warn("Debug mode should be disabled in production")

        if "*" in self.ALLOWED_HOSTS:
            import warnings
            warnings.warn("Wildcard allowed hosts should be avoided in production")

    def _validate_development_settings(self):
        """Validate settings for development environment"""
        # Development-specific validations
        if not self.DEBUG:
            import warnings
            warnings.warn("Debug mode is disabled in development")

        # Set development-friendly defaults
        if not self.CORS_ORIGINS or self.CORS_ORIGINS == ["*"]:
            self.CORS_ORIGINS = [
                "http://localhost:3000",
                "http://localhost:3001",
                "http://127.0.0.1:3000",
                "http://127.0.0.1:3001"
            ]

# Global settings instance
settings = Settings()

# Environment-specific optimizations
if settings.ENVIRONMENT == "production":
    # Production optimizations
    import asyncio

    # Set UVLoop for better performance if available
    try:
        import uvloop
        asyncio.set_event_loop_policy(uvloop.EventLoopPolicy())
    except ImportError:
        pass  # UVLoop not available, use standard asyncio

    # Optimize garbage collection for long-running application
    import gc
    gc.set_threshold(700, 10, 10)

elif settings.ENVIRONMENT == "development":
    # Development optimizations
    import asyncio

    # Enable debug mode for asyncio
    asyncio.get_event_loop().set_debug(settings.DEBUG)

# Export settings for use across the application
__all__ = ["settings", "Settings"]