"""
Async cache system for FPS AI Assistant
Redis-based caching for scalability and performance
"""

import redis.asyncio as redis
import json
import asyncio
import hashlib
import logging
from typing import Optional, Any, Dict, Union
from datetime import datetime, timedelta
import pickle

from .config import settings

logger = logging.getLogger(__name__)

class AsyncCache:
    """High-performance async cache with Redis backend"""

    def __init__(self):
        self.redis_url = settings.REDIS_URL
        self.redis: Optional[redis.Redis] = None
        self._lock = asyncio.Lock()
        self._connected = False

        # Cache key prefixes for organization
        self._prefixes = {
            "user": "user:",
            "project": "project:",
            "agent": "agent:",
            "ai_response": "ai_resp:",
            "document": "doc:",
            "tool": "tool:",
            "health": "health:"
        }

    async def connect(self) -> bool:
        """Establish Redis connection with connection pooling"""
        async with self._lock:
            if self._connected and self.redis:
                return True

            try:
                # Redis connection with optimized settings
                self.redis = redis.from_url(
                    self.redis_url,
                    decode_responses=True,
                    max_connections=20,
                    retry_on_timeout=True,
                    socket_connect_timeout=5,
                    socket_keepalive=True,
                    socket_keepalive_options={},
                    health_check_interval=30
                )

                # Test connection
                await self.redis.ping()
                self._connected = True

                logger.info("Redis cache connected successfully")
                return True

            except Exception as e:
                logger.error(f"Failed to connect to Redis: {e}")
                self.redis = None
                self._connected = False
                return False

    async def disconnect(self):
        """Close Redis connection"""
        if self.redis:
            await self.redis.close()
            self._connected = False
            logger.info("Redis cache disconnected")

    def _make_key(self, category: str, identifier: str) -> str:
        """Create consistent cache keys"""
        prefix = self._prefixes.get(category, "")
        return f"{prefix}{identifier}"

    def _hash_key(self, key: str) -> str:
        """Create hash for long keys"""
        return hashlib.sha256(key.encode()).hexdigest()[:16]

    async def get(self, key: str) -> Optional[Any]:
        """Get value from cache"""
        if not self._connected or not self.redis:
            await self.connect()

        if not self.redis:
            return None

        try:
            value = await self.redis.get(key)
            if value:
                try:
                    # Try to deserialize JSON
                    return json.loads(value)
                except json.JSONDecodeError:
                    # Return as string if not JSON
                    return value
        except Exception as e:
            logger.warning(f"Cache get error for key {key}: {e}")

        return None

    async def set(
        self,
        key: str,
        value: Any,
        expire: Optional[int] = None,
        category: Optional[str] = None
    ) -> bool:
        """Set value in cache with optional expiration"""
        if not self._connected or not self.redis:
            await self.connect()

        if not self.redis:
            return False

        try:
            # Serialize value based on type
            if isinstance(value, (dict, list)):
                serialized_value = json.dumps(value)
            else:
                serialized_value = str(value)

            # Set expiration time
            if expire is None:
                expire = settings.CACHE_TTL

            # Set the value
            await self.redis.setex(key, expire, serialized_value)
            return True

        except Exception as e:
            logger.warning(f"Cache set error for key {key}: {e}")
            return False

    async def delete(self, key: str) -> bool:
        """Delete key from cache"""
        if not self._connected or not self.redis:
            return False

        try:
            await self.redis.delete(key)
            return True
        except Exception as e:
            logger.warning(f"Cache delete error for key {key}: {e}")
            return False

    async def exists(self, key: str) -> bool:
        """Check if key exists in cache"""
        if not self._connected or not self.redis:
            return False

        try:
            return bool(await self.redis.exists(key))
        except Exception as e:
            logger.warning(f"Cache exists error for key {key}: {e}")
            return False

    async def increment(self, key: str, amount: int = 1) -> Optional[int]:
        """Increment counter in cache"""
        if not self._connected or not self.redis:
            return None

        try:
            return await self.redis.incr(key, amount)
        except Exception as e:
            logger.warning(f"Cache increment error for key {key}: {e}")
            return None

    async def expire(self, key: str, seconds: int) -> bool:
        """Set expiration on existing key"""
        if not self._connected or not self.redis:
            return False

        try:
            return bool(await self.redis.expire(key, seconds))
        except Exception as e:
            logger.warning(f"Cache expire error for key {key}: {e}")
            return False

    async def get_many(self, keys: list[str]) -> Dict[str, Any]:
        """Get multiple values from cache efficiently"""
        if not self._connected or not self.redis:
            await self.connect()

        if not self.redis:
            return {}

        try:
            values = await self.redis.mget(keys)
            result = {}

            for key, value in zip(keys, values):
                if value:
                    try:
                        result[key] = json.loads(value)
                    except json.JSONDecodeError:
                        result[key] = value

            return result

        except Exception as e:
            logger.warning(f"Cache get_many error: {e}")
            return {}

    async def set_many(self, mapping: Dict[str, Any], expire: Optional[int] = None) -> bool:
        """Set multiple values in cache efficiently"""
        if not self._connected or not self.redis:
            await self.connect()

        if not self.redis:
            return False

        try:
            # Prepare data for pipeline
            pipe = self.redis.pipeline()

            for key, value in mapping.items():
                if isinstance(value, (dict, list)):
                    serialized_value = json.dumps(value)
                else:
                    serialized_value = str(value)

                if expire:
                    pipe.setex(key, expire, serialized_value)
                else:
                    pipe.set(key, serialized_value)

            await pipe.execute()
            return True

        except Exception as e:
            logger.warning(f"Cache set_many error: {e}")
            return False

    async def clear_pattern(self, pattern: str) -> int:
        """Clear all keys matching pattern"""
        if not self._connected or not self.redis:
            return 0

        try:
            keys = await self.redis.keys(pattern)
            if keys:
                return await self.redis.delete(*keys)
            return 0
        except Exception as e:
            logger.warning(f"Cache clear_pattern error for pattern {pattern}: {e}")
            return 0

    # Specialized cache methods for FPS application

    async def get_user_data(self, user_id: str) -> Optional[Dict]:
        """Get cached user data"""
        return await self.get(self._make_key("user", user_id))

    async def set_user_data(self, user_id: str, data: Dict, expire: int = 3600) -> bool:
        """Cache user data"""
        return await self.set(
            self._make_key("user", user_id),
            data,
            expire
        )

    async def get_project_data(self, project_id: str) -> Optional[Dict]:
        """Get cached project data"""
        return await self.get(self._make_key("project", project_id))

    async def set_project_data(self, project_id: str, data: Dict) -> bool:
        """Cache project data"""
        return await self.set(
            self._make_key("project", project_id),
            data,
            category="project"
        )

    async def cache_ai_response(
        self,
        agent_id: str,
        messages_hash: str,
        response: Dict,
        expire: int = 1800
    ) -> bool:
        """Cache AI responses for performance"""
        key = self._make_key("ai_response", f"{agent_id}:{messages_hash}")
        return await self.set(key, response, expire)

    async def get_ai_response(self, agent_id: str, messages_hash: str) -> Optional[Dict]:
        """Get cached AI response"""
        key = self._make_key("ai_response", f"{agent_id}:{messages_hash}")
        return await self.get(key)

    async def get_health_status(self) -> Dict:
        """Get cached health check results"""
        return await self.get(self._make_key("health", "status"))

    async def set_health_status(self, status: Dict) -> bool:
        """Cache health check results"""
        return await self.set(
            self._make_key("health", "status"),
            status,
            expire=30  # Health checks expire quickly
        )

    # Cache statistics and monitoring

    async def get_cache_stats(self) -> Dict:
        """Get cache performance statistics"""
        if not self._connected or not self.redis:
            return {"status": "disconnected"}

        try:
            info = await self.redis.info("memory")
            keyspace_info = await self.redis.info("keyspace")

            return {
                "status": "connected",
                "memory_used": info.get("used_memory_human", "0B"),
                "memory_peak": info.get("used_memory_peak_human", "0B"),
                "key_count": sum(db_info.get("keys", 0) for db_info in keyspace_info.values()),
                "hit_rate": "N/A",  # Would need additional tracking
                "connected_clients": "N/A"  # Would need additional tracking
            }

        except Exception as e:
            logger.warning(f"Cache stats error: {e}")
            return {"status": "error", "error": str(e)}

# Global cache instance
cache = AsyncCache()

# Cache decorator for functions
def cached(ttl: Optional[int] = None, category: Optional[str] = None):
    """Decorator for caching async function results"""
    def decorator(func):
        async def wrapper(*args, **kwargs):
            # Generate cache key from function name and arguments
            key_parts = [func.__name__]
            key_parts.extend([str(arg) for arg in args])
            key_parts.extend([f"{k}:{v}" for k, v in sorted(kwargs.items())])

            cache_key = ":".join(key_parts)

            # Check cache first
            cached_result = await cache.get(cache_key)
            if cached_result is not None:
                return cached_result

            # Execute function and cache result
            result = await func(*args, **kwargs)
            await cache.set(cache_key, result, ttl or settings.CACHE_TTL, category)

            return result
        return wrapper
    return decorator

# Utility functions for cache management

async def clear_user_cache(user_id: str) -> int:
    """Clear all cache entries for a specific user"""
    pattern = f"user:{user_id}:*"
    return await cache.clear_pattern(pattern)

async def clear_project_cache(project_id: str) -> int:
    """Clear all cache entries for a specific project"""
    pattern = f"project:{project_id}:*"
    return await cache.clear_pattern(pattern)

async def warm_cache() -> Dict[str, int]:
    """Warm up cache with frequently accessed data"""
    """This would be implemented based on specific application needs"""
    results = {}

    # Example: Cache frequently accessed system data
    # results["system_config"] = await cache_system_configuration()

    return results

# Export cache instance and utilities
__all__ = [
    "cache",
    "AsyncCache",
    "cached",
    "clear_user_cache",
    "clear_project_cache",
    "warm_cache"
]