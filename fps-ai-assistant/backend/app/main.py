"""
FPS AI Assistant - Main FastAPI Application
High-performance, scalable API for the Facts, Problems, Solutions system
"""

from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
import asyncio
import time
import logging
from contextlib import asynccontextmanager
from dotenv import load_dotenv
import os

# Load environment variables from .env file
load_dotenv(dotenv_path=".env")

from .core.config import settings
from .core.database import engine
from .core.cache import cache
from .routers import auth_router, health_router, solutions_router, agents_router, tools_router, documents_router, config_router, problems_router

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler("app.log")
    ]
)

logger = logging.getLogger(__name__)

# Lifespan context manager for startup/shutdown events
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Handle application startup and shutdown events"""
    logger.info("Starting FPS AI Assistant API...")

    # Startup tasks
    try:
        # Initialize cache connection
        await cache.connect()
        logger.info("Cache connected successfully")

        # Test database connection
        from sqlalchemy import text
        async with engine.begin() as conn:
            await conn.run_sync(lambda sync_conn: sync_conn.execute(text("SELECT 1")))
        logger.info("Database connected successfully")

        # Create tables if they don't exist
        from app.models.base import Base
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables created successfully")

        # Start background workers if needed
        # await start_background_workers()

        logger.info("Application startup completed successfully")

    except Exception as e:
        logger.error(f"Application startup failed: {e}")
        raise

    yield

    # Shutdown tasks
    logger.info("Shutting down FPS AI Assistant API...")

    try:
        # Close cache connection
        if cache.redis:
            await cache.redis.close()

        # Close database connections
        await engine.dispose()

        logger.info("Application shutdown completed successfully")

    except Exception as e:
        logger.error(f"Application shutdown error: {e}")

# Create FastAPI application with optimized settings
app = FastAPI(
    title="FPS AI Assistant API",
    description="Scalable AI-powered Facts, Problems, Solutions application",
    version="1.0.0",
    docs_url="/docs" if settings.ENVIRONMENT != "production" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT != "production" else None,
    openapi_url="/openapi.json" if settings.ENVIRONMENT != "production" else None,
    lifespan=lifespan
)

# Security middleware
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=settings.ALLOWED_HOSTS
)

# CORS middleware for cross-origin requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    max_age=3600,
)

# Performance monitoring middleware
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    """Add processing time to response headers"""
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time

    # Add custom headers for monitoring
    response.headers["X-Process-Time"] = str(process_time)
    response.headers["X-Request-ID"] = request.headers.get("X-Request-ID", "unknown")

    return response

# Global exception handler for better error responses
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Handle unhandled exceptions globally"""
    logger.error(f"Unhandled exception: {exc}", exc_info=True)

    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "message": "An unexpected error occurred. Please try again later.",
            "request_id": request.headers.get("X-Request-ID", "unknown")
        }
    )

# Health check endpoint (always available)
@app.get("/health", tags=["health"])
async def health_check():
    """Basic health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": time.time(),
        "environment": settings.ENVIRONMENT
    }

# Include routers with proper prefixes
api_prefix = "/api"

# Core routers
app.include_router(auth_router, prefix=f"{api_prefix}/auth", tags=["authentication"])
app.include_router(health_router, prefix=f"{api_prefix}/health", tags=["health"])
app.include_router(solutions_router, prefix=f"{api_prefix}/solutions", tags=["solutions"])
app.include_router(problems_router, prefix=f"{api_prefix}/problems", tags=["problems"])

# Include new routers
app.include_router(agents_router, prefix=f"{api_prefix}/agents", tags=["agents"])
app.include_router(tools_router, prefix=f"{api_prefix}/tools", tags=["tools"])
app.include_router(documents_router, prefix=f"{api_prefix}/documents", tags=["documents"])
app.include_router(config_router, prefix=f"{api_prefix}/config", tags=["configuration"])

# TODO: Add remaining routers as they are implemented
# app.include_router(projects.router, prefix=f"{api_prefix}/projects", tags=["projects"])
# app.include_router(fps.router, prefix=f"{api_prefix}/fps", tags=["fps"])
# app.include_router(ai.router, prefix=f"{api_prefix}/ai", tags=["ai"])

# Root endpoint
@app.get("/")
async def root():
    """Root endpoint with API information"""
    return {
        "name": "FPS AI Assistant API",
        "version": "1.0.0",
        "docs": "/docs" if settings.ENVIRONMENT != "production" else None,
        "health": "/health"
    }

# Conditional production optimizations
if settings.ENVIRONMENT == "production":
    # Disable documentation endpoints in production
    app.docs_url = None
    app.redoc_url = None
    app.openapi_url = None

    # Add additional security headers
    @app.middleware("http")
    async def add_security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response

# Development helpers
if settings.ENVIRONMENT == "development":
    # Add development logging
    @app.middleware("http")
    async def log_requests(request: Request, call_next):
        logger.info(f"{request.method} {request.url} - {request.client.host}")
        response = await call_next(request)
        logger.info(f"Response status: {response.status_code}")
        return response

# Application startup banner
logger.info("=" * 60)
logger.info("FPS AI Assistant API Starting...")
logger.info(f"Environment: {settings.ENVIRONMENT}")
logger.info(f"API Base URL: {settings.API_BASE_URL}")
logger.info(f"CORS Origins: {settings.CORS_ORIGINS}")
logger.info(f"Max Workers: {settings.MAX_WORKERS}")

# Debug environment variables (development only)
if settings.ENVIRONMENT == "development":
    import os
    api_key = os.getenv("OPENROUTER_API_KEY")
    google_key = os.getenv("GOOGLE_AI_API_KEY")
    logger.info(f"OpenRouter API Key loaded: {bool(api_key)}")
    logger.info(f"Google AI API Key loaded: {bool(google_key)}")

logger.info("=" * 60)

# Export app for uvicorn/gunicorn
__all__ = ["app"]
