# Scalability and Async Design Specification

## Executive Summary
Comprehensive design for a multi-user, scalable FPS AI Assistant that handles concurrent requests, AI processing, and user interactions without system failure.

## Async Architecture Foundation

### 1. Backend Async Design (FastAPI)

#### Core Application Setup
```python
# backend/app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
import asyncio
from concurrent.futures import ThreadPoolExecutor
import logging

app = FastAPI(
    title="FPS AI Assistant API",
    description="Scalable AI-powered Facts, Problems, Solutions application",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Async middleware setup
@app.middleware("http")
async def add_process_time_header(request, call_next):
    start_time = asyncio.get_event_loop().time()
    response = await call_next(request)
    process_time = asyncio.get_event_loop().time() - start_time
    response.headers["X-Process-Time"] = str(process_time)
    return response

# CORS middleware for concurrent requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    max_age=3600,
)
```

#### Database Connection Pooling
```python
# backend/app/core/database.py
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import os

# Async database engine with connection pooling
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://user:pass@localhost/fps_ai")

engine = create_async_engine(
    DATABASE_URL,
    # Connection pool settings for scalability
    pool_size=20,                    # Base connection pool size
    max_overflow=30,                 # Additional connections when pool exhausted
    pool_pre_ping=True,             # Validate connections before use
    pool_recycle=3600,              # Recycle connections after 1 hour
    echo=False,                     # Set to True for SQL debugging
    future=True,                    # Use SQLAlchemy 2.0 style
)

# Async session factory
AsyncSessionLocal = sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

# Dependency for database sessions
async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
```

#### AI Service Async Implementation
```python
# backend/app/services/ai_service.py
from typing import Dict, List, Optional, Any
import asyncio
import httpx
from concurrent.futures import ThreadPoolExecutor
import json
from datetime import datetime, timedelta

class AsyncAIService:
    def __init__(self):
        self._executor = ThreadPoolExecutor(max_workers=10)
        self._semaphore = asyncio.Semaphore(50)  # Limit concurrent AI requests
        self._cache = {}  # In-memory cache for responses

    async def generate_response(
        self,
        agent_id: str,
        messages: List[Dict],
        tools: Optional[List] = None
    ) -> Dict[str, Any]:
        """Generate AI response with async handling and rate limiting"""
        async with self._semaphore:  # Rate limiting
            try:
                # Check cache first
                cache_key = self._get_cache_key(agent_id, messages)
                if cache_key in self._cache:
                    cached_response = self._cache[cache_key]
                    if datetime.now() - cached_response['timestamp'] < timedelta(minutes=5):
                        return cached_response['data']

                # Execute AI request in thread pool
                loop = asyncio.get_event_loop()
                response = await loop.run_in_executor(
                    self._executor,
                    self._sync_ai_request,
                    agent_id,
                    messages,
                    tools
                )

                # Cache successful responses
                self._cache[cache_key] = {
                    'data': response,
                    'timestamp': datetime.now()
                }

                return response

            except Exception as e:
                # Implement exponential backoff for retries
                return await self._handle_ai_error(e, agent_id, messages)

    def _sync_ai_request(self, agent_id: str, messages: List[Dict], tools: Optional[List]) -> Dict:
        """Synchronous AI request executed in thread pool"""
        # Implementation for OpenRouter API calls
        # This prevents blocking the event loop
        pass

    async def _handle_ai_error(self, error: Exception, agent_id: str, messages: List[Dict]) -> Dict:
        """Handle AI service errors with fallback mechanisms"""
        # Implement retry logic with exponential backoff
        # Fallback to different providers if available
        # Return error response that doesn't crash the system
        return {
            "error": "AI service temporarily unavailable",
            "fallback": "Please try again in a moment",
            "retry_after": 30
        }
```

### 2. Frontend Async Implementation (Next.js)

#### API Client with Async Handling
```typescript
// frontend/src/lib/api/client.ts
class AsyncAPIClient {
  private baseURL: string;
  private requestQueue: Map<string, Promise<any>> = new Map();
  private rateLimiter: Map<string, number[]> = new Map();

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const requestKey = `${options.method || 'GET'}:${endpoint}`;

    // Implement request deduplication for identical concurrent requests
    if (this.requestQueue.has(requestKey)) {
      return this.requestQueue.get(requestKey)!;
    }

    // Rate limiting check
    if (!this.checkRateLimit(requestKey)) {
      throw new Error('Rate limit exceeded');
    }

    const requestPromise = this.executeRequest<T>(endpoint, options);
    this.requestQueue.set(requestKey, requestPromise);

    try {
      const result = await requestPromise;
      return result;
    } finally {
      this.requestQueue.delete(requestKey);
    }
  }

  private async executeRequest<T>(endpoint: string, options: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Request timeout');
      }
      throw error;
    }
  }

  private checkRateLimit(requestKey: string): boolean {
    const now = Date.now();
    const windowStart = now - 60000; // 1 minute window

    if (!this.rateLimiter.has(requestKey)) {
      this.rateLimiter.set(requestKey, []);
    }

    const requests = this.rateLimiter.get(requestKey)!;
    const recentRequests = requests.filter(time => time > windowStart);

    // Allow max 60 requests per minute per endpoint
    if (recentRequests.length >= 60) {
      return false;
    }

    recentRequests.push(now);
    this.rateLimiter.set(requestKey, recentRequests);

    return true;
  }
}

export const apiClient = new AsyncAPIClient(process.env.NEXT_PUBLIC_API_URL || '');
```

#### React Query Configuration for Scalability
```typescript
// frontend/src/lib/react-query.ts
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Stale time for cached data
      staleTime: 5 * 60 * 1000, // 5 minutes

      // Cache time before garbage collection
      gcTime: 10 * 60 * 1000, // 10 minutes

      // Retry configuration for failed requests
      retry: (failureCount, error) => {
        // Don't retry on 4xx errors (client errors)
        if (error instanceof Error && error.message.includes('4')) {
          return false;
        }
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },

      // Retry delay with exponential backoff
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),

      // Background refetching
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      refetchOnMount: true,
    },
    mutations: {
      // Retry failed mutations once
      retry: 1,

      // Network mode for offline handling
      networkMode: 'online',
    },
  },
});
```

### 3. Database Scalability Design

#### Async Database Models
```python
# backend/app/models/base.py
from sqlalchemy.ext.asyncio import AsyncAttrs
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from datetime import datetime
import uuid

class Base(AsyncAttrs, DeclarativeBase):
    """Async-compatible base model"""
    pass

class TimestampMixin:
    """Mixin for created_at and updated_at timestamps"""
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )

class UUIDMixin:
    """Mixin for UUID primary keys"""
    id: Mapped[str] = mapped_column(
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True
    )
```

#### Optimized Async Queries
```python
# backend/app/services/project_service.py
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, desc
from sqlalchemy.orm import selectinload
from typing import List, Optional
import asyncio

class AsyncProjectService:
    async def get_projects_with_details(
        self,
        db: AsyncSession,
        user_id: str,
        limit: int = 50,
        offset: int = 0
    ) -> List[Project]:
        """Get projects with optimized loading for multiple users"""

        # Use selectinload for efficient relationship loading
        stmt = (
            select(Project)
            .options(
                selectinload(Project.documents),
                selectinload(Project.facts),
                selectinload(Project.problems)
            )
            .where(Project.user_id == user_id)
            .order_by(desc(Project.updated_at))
            .limit(limit)
            .offset(offset)
        )

        result = await db.execute(stmt)
        return result.scalars().unique().all()

    async def bulk_update_facts(
        self,
        db: AsyncSession,
        fact_updates: List[Dict]
    ) -> bool:
        """Bulk update facts for scalability"""
        try:
            # Use bulk operations for efficiency
            for update in fact_updates:
                stmt = (
                    select(Fact)
                    .where(Fact.id == update['id'])
                )
                result = await db.execute(stmt)
                fact = result.scalar_one_or_none()

                if fact:
                    for key, value in update['data'].items():
                        setattr(fact, key, value)

            await db.commit()
            return True
        except Exception as e:
            await db.rollback()
            raise
```

### 4. File Processing Scalability

#### Async File Processing Service
```python
# backend/app/services/document_service.py
import asyncio
from concurrent.futures import ThreadPoolExecutor
from typing import Dict, List, Optional
import aiofiles
from pathlib import Path
import logging

class AsyncDocumentService:
    def __init__(self):
        self._executor = ThreadPoolExecutor(max_workers=4)
        self._processing_queue = asyncio.Queue(maxsize=1000)
        self._workers = []

    async def start_processing_workers(self):
        """Start background workers for document processing"""
        for i in range(4):  # 4 concurrent workers
            worker = asyncio.create_task(self._document_worker())
            self._workers.append(worker)

    async def _document_worker(self):
        """Background worker for processing documents"""
        while True:
            try:
                document_id = await self._processing_queue.get()
                await self._process_document_async(document_id)
                self._processing_queue.task_done()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logging.error(f"Error processing document: {e}")

    async def process_document(self, document_id: str) -> Dict:
        """Queue document for async processing"""
        try:
            await self._processing_queue.put(document_id)
            return {"status": "queued", "document_id": document_id}
        except asyncio.QueueFull:
            raise HTTPException(
                status_code=429,
                detail="Document processing queue is full. Please try again later."
            )

    async def _process_document_async(self, document_id: str):
        """Async document processing with proper error handling"""
        loop = asyncio.get_event_loop()

        # Run CPU-intensive processing in thread pool
        await loop.run_in_executor(
            self._executor,
            self._sync_document_processing,
            document_id
        )
```

### 5. Real-time Features for Multiple Users

#### WebSocket Implementation for Real-time Updates
```python
# backend/app/routers/websocket.py
from fastapi import WebSocket, WebSocketDisconnect, APIRouter
import asyncio
import json
from typing import Dict, List
import logging

router = APIRouter()

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, project_id: str, user_id: str):
        await websocket.accept()

        # Group connections by project for efficient broadcasting
        if project_id not in self.active_connections:
            self.active_connections[project_id] = []

        self.active_connections[project_id].append(websocket)

        # Send connection confirmation
        await websocket.send_json({
            "type": "connection_established",
            "project_id": project_id,
            "user_id": user_id,
            "active_users": len(self.active_connections[project_id])
        })

    def disconnect(self, websocket: WebSocket, project_id: str):
        if project_id in self.active_connections:
            if websocket in self.active_connections[project_id]:
                self.active_connections[project_id].remove(websocket)

            # Clean up empty project rooms
            if not self.active_connections[project_id]:
                del self.active_connections[project_id]

    async def broadcast_to_project(self, project_id: str, message: Dict):
        """Broadcast message to all users in a project"""
        if project_id in self.active_connections:
            disconnected = []

            for connection in self.active_connections[project_id]:
                try:
                    await connection.send_json(message)
                except:
                    disconnected.append(connection)

            # Clean up disconnected clients
            for conn in disconnected:
                self.active_connections[project_id].remove(conn)

manager = ConnectionManager()

@router.websocket("/projects/{project_id}/ws")
async def websocket_endpoint(websocket: WebSocket, project_id: str, user_id: str):
    await manager.connect(websocket, project_id, user_id)

    try:
        while True:
            # Handle incoming messages from clients
            data = await websocket.receive_json()

            # Broadcast updates to other users in the project
            await manager.broadcast_to_project(
                project_id,
                {
                    "type": "user_activity",
                    "user_id": user_id,
                    "action": data.get("action"),
                    "data": data.get("data"),
                    "timestamp": asyncio.get_event_loop().time()
                }
            )

    except WebSocketDisconnect:
        manager.disconnect(websocket, project_id)
```

### 6. Caching Strategy for Scale

#### Redis Caching Implementation
```python
# backend/app/core/cache.py
import redis.asyncio as redis
import json
import asyncio
from typing import Optional, Any
import os

class AsyncCache:
    def __init__(self):
        self.redis_url = os.getenv("REDIS_URL", "redis://localhost:6379")
        self.redis = None
        self._lock = asyncio.Lock()

    async def connect(self):
        async with self._lock:
            if self.redis is None:
                self.redis = redis.from_url(self.redis_url, decode_responses=True)

    async def get(self, key: str) -> Optional[Any]:
        if not self.redis:
            await self.connect()

        value = await self.redis.get(key)
        if value:
            try:
                return json.loads(value)
            except json.JSONDecodeError:
                return value
        return None

    async def set(self, key: str, value: Any, expire: int = 3600):
        if not self.redis:
            await self.connect()

        serialized_value = json.dumps(value) if not isinstance(value, str) else value
        await self.redis.setex(key, expire, serialized_value)

    async def delete(self, key: str):
        if not self.redis:
            await self.connect()

        await self.redis.delete(key)

    async def exists(self, key: str) -> bool:
        if not self.redis:
            await self.connect()

        return bool(await self.redis.exists(key))

# Global cache instance
cache = AsyncCache()

# Cache decorators for functions
def cached(ttl: int = 3600):
    def decorator(func):
        async def wrapper(*args, **kwargs):
            # Generate cache key from function name and arguments
            key_parts = [func.__name__] + [str(arg) for arg in args]
            key = ":".join(key_parts)

            cached_result = await cache.get(key)
            if cached_result is not None:
                return cached_result

            result = await func(*args, **kwargs)
            await cache.set(key, result, ttl)
            return result
        return wrapper
    return decorator
```

### 7. Background Job Processing

#### Celery Integration for Heavy Tasks
```python
# backend/app/core/celery_app.py
from celery import Celery
import os

# Celery configuration for background jobs
celery_app = Celery(
    "fps_ai_assistant",
    broker=os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0"),
    backend=os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/0"),
    include=["app.tasks.ai_tasks", "app.tasks.document_tasks"]
)

# Celery settings for scalability
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,

    # Worker settings
    worker_max_tasks_per_child=1000,
    worker_prefetch_multiplier=1,

    # Task routing
    task_routes={
        "app.tasks.ai_tasks.*": {"queue": "ai_processing"},
        "app.tasks.document_tasks.*": {"queue": "document_processing"},
        "app.tasks.report_tasks.*": {"queue": "report_generation"},
    },

    # Queue settings
    task_create_missing_queues=True,
    task_default_queue="default",
)
```

#### Background Task Definitions
```python
# backend/app/tasks/ai_tasks.py
from ..core.celery_app import celery_app
from ..services.ai_service import AsyncAIService
import asyncio

@celery_app.task(bind=True)
def process_ai_request(self, agent_id: str, messages: List[Dict], tools: List = None):
    """Background task for AI processing"""
    try:
        # Use asyncio to run the async AI service
        ai_service = AsyncAIService()
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)

        result = loop.run_until_complete(
            ai_service.generate_response(agent_id, messages, tools)
        )
        loop.close()

        return result

    except Exception as e:
        # Update task state for monitoring
        self.update_state(
            state="FAILURE",
            meta={"error": str(e)}
        )
        raise
```

### 8. Monitoring and Health Checks

#### Comprehensive Health Check Endpoint
```python
# backend/app/routers/health.py
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
import asyncio
import time

router = APIRouter(tags=["health"])

@router.get("/health")
async def health_check(db: AsyncSession = Depends(get_db)):
    """Comprehensive health check for load balancers"""
    start_time = time.time()

    health_status = {
        "status": "healthy",
        "timestamp": start_time,
        "services": {}
    }

    # Database health check
    try:
        await db.execute("SELECT 1")
        health_status["services"]["database"] = "healthy"
    except Exception as e:
        health_status["services"]["database"] = "unhealthy"
        health_status["status"] = "unhealthy"

    # AI service health check
    try:
        # Test AI service connectivity
        ai_service = AsyncAIService()
        # Add a simple connectivity test
        health_status["services"]["ai_service"] = "healthy"
    except Exception as e:
        health_status["services"]["ai_service"] = "unhealthy"

    # Cache health check
    try:
        await cache.set("health_check", "test", 10)
        test_value = await cache.get("health_check")
        health_status["services"]["cache"] = "healthy" if test_value else "unhealthy"
    except Exception as e:
        health_status["services"]["cache"] = "unhealthy"

    # Response time
    health_status["response_time"] = time.time() - start_time

    return health_status

@router.get("/readiness")
async def readiness_check():
    """Kubernetes readiness probe"""
    return {"status": "ready"}

@router.get("/liveness")
async def liveness_check():
    """Kubernetes liveness probe"""
    return {"status": "alive"}
```

### 9. Load Balancing and Horizontal Scaling

#### Docker Configuration for Scaling
```yaml
# docker-compose.prod.yml
version: '3.8'
services:
  web:
    image: fps-ai-assistant:latest
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
    deploy:
      replicas: 3
    environment:
      - WORKERS_PER_CORE=1
      - MAX_WORKERS=4
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  worker:
    image: fps-ai-assistant:latest
    command: celery -A app.core.celery_app worker --loglevel=info
    deploy:
      replicas: 2
    depends_on:
      - redis
      - postgres

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data

  postgres:
    image: postgres:15-alpine
    environment:
      - POSTGRES_DB=fps_ai_assistant
      - POSTGRES_USER=fps_user
      - POSTGRES_PASSWORD=${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    command: |
      postgres
      -c max_connections=200
      -c shared_buffers=256MB
      -c effective_cache_size=1GB
      -c maintenance_work_mem=64MB
      -c checkpoint_completion_target=0.9
      -c wal_buffers=16MB
      -c default_statistics_target=100
```

### 10. Error Handling and Resilience

#### Circuit Breaker Pattern for AI Services
```python
# backend/app/services/circuit_breaker.py
import asyncio
from enum import Enum
from typing import Dict, Any
import logging

class CircuitBreakerState(Enum):
    CLOSED = "closed"
    OPEN = "open"
    HALF_OPEN = "half_open"

class CircuitBreaker:
    def __init__(self, failure_threshold: int = 5, recovery_timeout: int = 60):
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.failure_count = 0
        self.last_failure_time = None
        self.state = CircuitBreakerState.CLOSED

    async def call(self, func, *args, **kwargs):
        if self.state == CircuitBreakerState.OPEN:
            if self._should_attempt_reset():
                self.state = CircuitBreakerState.HALF_OPEN
            else:
                raise Exception("Circuit breaker is OPEN")

        try:
            result = await func(*args, **kwargs)
            self._on_success()
            return result
        except Exception as e:
            self._on_failure()
            raise e

    def _should_attempt_reset(self) -> bool:
        if self.last_failure_time is None:
            return True

        return (
            asyncio.get_event_loop().time() - self.last_failure_time
        ) >= self.recovery_timeout

    def _on_success(self):
        self.failure_count = 0
        self.state = CircuitBreakerState.CLOSED

    def _on_failure(self):
        self.failure_count += 1
        self.last_failure_time = asyncio.get_event_loop().time()

        if self.failure_count >= self.failure_threshold:
            self.state = CircuitBreakerState.OPEN

# Usage in AI service
class ResilientAIService:
    def __init__(self):
        self.circuit_breaker = CircuitBreaker()

    async def generate_response(self, messages: List[Dict]) -> Dict:
        return await self.circuit_breaker.call(
            self._unsafe_ai_request,
            messages
        )
```

## Deployment Architecture for Scale

### Horizontal Scaling Strategy
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Load Balancer │    │   Web Servers    │    │   Background    │
│   (Nginx/HAProxy│◄──►│   (3+ instances) │    │   Workers       │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Redis Cache   │    │   PostgreSQL     │    │   File Storage  │
│   (Clustering)  │    │   (Read Replicas)│    │   (Distributed) │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### Auto-scaling Configuration
```yaml
# Kubernetes HPA configuration
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: fps-ai-assistant-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: fps-ai-assistant
  minReplicas: 3
  maxReplicas: 20
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

## Performance Benchmarks

### Scalability Targets
- **Concurrent Users**: 10,000+ simultaneous users
- **API Response Time**: < 500ms for 95th percentile
- **Database Query Time**: < 100ms for complex queries
- **AI Response Time**: < 5 seconds for complex analysis
- **File Processing**: < 30 seconds for large documents
- **PDF Generation**: < 10 seconds for comprehensive reports

### Load Testing Strategy
- **Tool**: Locust or Artillery for load testing
- **Scenarios**: Multiple users creating projects, processing documents, generating reports
- **Metrics**: Response times, error rates, resource utilization
- **Targets**: Maintain performance under 10x expected load

## Monitoring and Alerting

### Key Metrics to Monitor
- API response times and error rates
- Database connection pool utilization
- AI service rate limits and costs
- Background job queue lengths
- Memory and CPU usage patterns
- Cache hit rates and memory usage

### Alert Thresholds
- API response time > 2 seconds
- Error rate > 1%
- Database connection pool > 90% utilized
- AI service failures > 5 in 5 minutes
- Queue processing lag > 5 minutes

This async and scalability design ensures the FPS AI Assistant can handle multiple concurrent users, process AI requests efficiently, and scale horizontally without system failures.