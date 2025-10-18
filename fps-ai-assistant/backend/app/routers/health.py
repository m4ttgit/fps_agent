"""
Health check endpoints for monitoring and load balancer integration
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import asyncio
import time
from datetime import datetime
from typing import Dict, Any

from ..core.database import get_db, check_database_health, get_pool_status
from ..core.cache import cache
from ..core.config import settings

router = APIRouter()

@router.get("/", summary="Basic Health Check")
async def health_check() -> Dict[str, Any]:
    """
    Basic health check endpoint for load balancers and monitoring systems.
    Returns minimal data for fast response times.
    """
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "environment": settings.ENVIRONMENT,
        "version": "1.0.0"
    }

@router.get("/detailed", summary="Detailed Health Check")
async def detailed_health_check(db: AsyncSession = Depends(get_db)) -> Dict[str, Any]:
    """
    Comprehensive health check including database, cache, and service status.
    Used for detailed monitoring and troubleshooting.
    """
    start_time = time.time()
    health_data = {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "environment": settings.ENVIRONMENT,
        "version": "1.0.0",
        "response_time": 0,
        "services": {}
    }

    # Check database health
    try:
        db_health = await check_database_health()
        health_data["services"]["database"] = db_health

        if db_health["status"] != "healthy":
            health_data["status"] = "unhealthy"

    except Exception as e:
        health_data["services"]["database"] = {
            "status": "error",
            "error": str(e)
        }
        health_data["status"] = "unhealthy"

    # Check cache health
    try:
        cache_stats = await cache.get_cache_stats()
        health_data["services"]["cache"] = cache_stats

        if cache_stats.get("status") == "error":
            health_data["status"] = "degraded"

    except Exception as e:
        health_data["services"]["cache"] = {
            "status": "error",
            "error": str(e)
        }
        health_data["status"] = "degraded"

    # Check AI services availability
    try:
        # Simple connectivity check for AI providers
        ai_status = "available"

        # Check if API keys are configured
        if not settings.OPENROUTER_API_KEY:
            ai_status = "not_configured"
            health_data["status"] = "degraded"

        health_data["services"]["ai_providers"] = {
            "status": ai_status,
            "openrouter_configured": bool(settings.OPENROUTER_API_KEY),
            "openai_configured": bool(settings.OPENAI_API_KEY),
            "anthropic_configured": bool(settings.ANTHROPIC_API_KEY)
        }

    except Exception as e:
        health_data["services"]["ai_providers"] = {
            "status": "error",
            "error": str(e)
        }
        health_data["status"] = "degraded"

    # Calculate total response time
    health_data["response_time"] = time.time() - start_time

    return health_data

@router.get("/readiness", summary="Kubernetes Readiness Probe")
async def readiness_check() -> Dict[str, str]:
    """
    Kubernetes readiness probe endpoint.
    Used by Kubernetes to determine if the pod is ready to receive traffic.
    """
    # Simple readiness check - if we can connect to database, we're ready
    try:
        async with AsyncSessionLocal() as session:
            await session.execute("SELECT 1")
        return {"status": "ready"}
    except Exception:
        raise HTTPException(status_code=503, detail="Not ready")

@router.get("/liveness", summary="Kubernetes Liveness Probe")
async def liveness_check() -> Dict[str, str]:
    """
    Kubernetes liveness probe endpoint.
    Used by Kubernetes to determine if the pod should be restarted.
    """
    # Simple liveness check - if the app is responding, it's alive
    return {"status": "alive"}

@router.get("/metrics", summary="Application Metrics")
async def get_metrics() -> Dict[str, Any]:
    """
    Get application performance metrics for monitoring systems.
    Compatible with Prometheus and other monitoring tools.
    """
    try:
        # Database pool metrics
        pool_stats = await get_pool_status()

        # Cache metrics
        cache_stats = await cache.get_cache_stats()

        # System metrics (basic)
        import psutil
        import os

        process = psutil.Process(os.getpid())
        memory_info = process.memory_info()
        cpu_times = process.cpu_times()

        metrics = {
            "database": {
                "pool_size": pool_stats.get("pool_size", 0),
                "connections_used": pool_stats.get("checked_out", 0),
                "connections_available": pool_stats.get("checked_in", 0)
            },
            "cache": {
                "status": cache_stats.get("status", "unknown"),
                "memory_used": cache_stats.get("memory_used", "0B"),
                "hit_rate": cache_stats.get("hit_rate", "N/A")
            },
            "system": {
                "memory_rss_mb": memory_info.rss / 1024 / 1024,
                "memory_vms_mb": memory_info.vms / 1024 / 1024,
                "cpu_user_seconds": cpu_times.user,
                "cpu_system_seconds": cpu_times.system,
                "threads": process.num_threads()
            },
            "timestamp": datetime.utcnow().isoformat()
        }

        return metrics

    except Exception as e:
        # Return basic metrics even if some checks fail
        return {
            "error": f"Metrics collection failed: {str(e)}",
            "timestamp": datetime.utcnow().isoformat()
        }

@router.post("/maintenance/cache/clear", summary="Clear Application Cache")
async def clear_cache() -> Dict[str, str]:
    """
    Clear application cache (admin function).
    Useful for troubleshooting and cache invalidation.
    """
    try:
        # Clear all cache entries
        cleared_count = 0

        # This would need to be implemented based on cache structure
        # For now, return success
        cleared_count = await cache.clear_pattern("*")

        return {
            "status": "success",
            "message": f"Cleared {cleared_count} cache entries",
            "timestamp": datetime.utcnow().isoformat()
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to clear cache: {str(e)}"
        )

@router.get("/dependencies", summary="Check External Dependencies")
async def check_dependencies() -> Dict[str, Any]:
    """
    Check status of external dependencies and services.
    Useful for troubleshooting connectivity issues.
    """
    dependencies = {
        "database": {"status": "unknown"},
        "cache": {"status": "unknown"},
        "ai_providers": {"status": "unknown"},
        "file_storage": {"status": "unknown"}
    }

    # Check database
    try:
        db_health = await check_database_health()
        dependencies["database"] = {
            "status": db_health["status"],
            "response_time": db_health.get("response_time", 0)
        }
    except Exception as e:
        dependencies["database"] = {
            "status": "error",
            "error": str(e)
        }

    # Check cache
    try:
        cache_stats = await cache.get_cache_stats()
        dependencies["cache"] = {
            "status": cache_stats.get("status", "unknown")
        }
    except Exception as e:
        dependencies["cache"] = {
            "status": "error",
            "error": str(e)
        }

    # Check AI providers (basic connectivity)
    try:
        # This would implement actual connectivity checks
        ai_providers_status = []

        if settings.OPENROUTER_API_KEY:
            ai_providers_status.append({
                "provider": "openrouter",
                "status": "configured"
            })

        if settings.OPENAI_API_KEY:
            ai_providers_status.append({
                "provider": "openai",
                "status": "configured"
            })

        dependencies["ai_providers"] = {
            "status": "available" if ai_providers_status else "not_configured",
            "providers": ai_providers_status
        }

    except Exception as e:
        dependencies["ai_providers"] = {
            "status": "error",
            "error": str(e)
        }

    return {
        "dependencies": dependencies,
        "timestamp": datetime.utcnow().isoformat()
    }