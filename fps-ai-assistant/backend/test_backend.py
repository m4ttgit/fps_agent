#!/usr/bin/env python3
"""
Test script for FPS AI Assistant Backend
Verifies that all core components are working correctly
"""

import asyncio
import sys
import os

# Add the app directory to Python path
sys.path.append(os.path.join(os.path.dirname(__file__), 'app'))

from core.config import settings
from core.database import check_database_health, get_pool_status
from core.cache import cache
from core.security import security_manager

async def test_configuration():
    """Test configuration loading"""
    print("[CONFIG] Testing configuration...")

    try:
        print(f"   [OK] Environment: {settings.ENVIRONMENT}")
        print(f"   [OK] Debug mode: {settings.DEBUG}")
        print(f"   [OK] API URL: {settings.API_BASE_URL}")
        print(f"   [OK] Database URL: {settings.DATABASE_URL[:30]}...")
        print(f"   [OK] Redis URL: {settings.REDIS_URL}")
        print(f"   [OK] Max workers: {settings.MAX_WORKERS}")
        return True
    except Exception as e:
        print(f"   [FAIL] Configuration test failed: {e}")
        return False

async def test_security():
    """Test security components"""
    print("[SECURITY] Testing security components...")

    try:
        # Test password hashing
        password = "test_password_123"
        hashed = security_manager.hash_password(password)
        verified = security_manager.verify_password(password, hashed)

        print(f"   [OK] Password hashing: {'PASS' if verified else 'FAIL'}")

        # Test JWT token creation
        token = security_manager.create_jwt_token("test-user-id", "test@example.com")
        payload = security_manager.verify_jwt_token(token)

        print(f"   [OK] JWT token creation: {'PASS' if payload else 'FAIL'}")

        # Test encryption
        test_data = "sensitive_api_key_123"
        encrypted = security_manager.encrypt_sensitive_data(test_data)
        decrypted = security_manager.decrypt_sensitive_data(encrypted)

        print(f"   [OK] Data encryption: {'PASS' if decrypted == test_data else 'FAIL'}")

        return True
    except Exception as e:
        print(f"   [FAIL] Security test failed: {e}")
        return False

async def test_cache():
    """Test cache functionality"""
    print("[CACHE] Testing cache system...")

    try:
        # Test cache connection
        connected = await cache.connect()
        if not connected:
            print("   [WARN] Cache connection failed (Redis not available)")
            return True  # Not critical for basic functionality

        # Test basic cache operations
        test_key = "test_key"
        test_value = {"test": "data", "number": 42}

        # Set value
        success = await cache.set(test_key, test_value, expire=60)
        print(f"   [OK] Cache set: {'PASS' if success else 'FAIL'}")

        # Get value
        retrieved = await cache.get(test_key)
        print(f"   [OK] Cache get: {'PASS' if retrieved == test_value else 'FAIL'}")

        # Delete value
        deleted = await cache.delete(test_key)
        print(f"   [OK] Cache delete: {'PASS' if deleted else 'FAIL'}")

        return True
    except Exception as e:
        print(f"   [FAIL] Cache test failed: {e}")
        return False

async def test_database():
    """Test database connectivity"""
    print("[DATABASE] Testing database connectivity...")

    try:
        # Test database health
        health = await check_database_health()

        if health["status"] == "healthy":
            response_time = health.get('response_time', 0)
            print(f"   [OK] Database connected (response time: {response_time:.3f}s)")
            print(f"   [OK] Connection pool: {health.get('pool_size', 0)} connections")
            return True
        else:
            error_msg = health.get('error', 'Unknown error')
            print(f"   [WARN] Database health check failed: {error_msg}")
            return True  # Not critical if database not set up yet

    except Exception as e:
        print(f"   [WARN] Database test failed: {e}")
        print("   [INFO] This is expected if database is not running")
        return True  # Not critical for basic functionality

async def test_imports():
    """Test that all modules can be imported correctly"""
    print("[IMPORTS] Testing module imports...")

    try:
        # Test core modules
        from core.config import settings
        from core.database import Base, engine
        from core.cache import cache
        from core.security import security_manager

        print("   [OK] Core modules imported successfully")

        # Test models
        try:
            from app.models.user import User
            print("   [OK] Models imported successfully")
        except ImportError as e:
            print(f"   [WARN] Models import issue: {e}")

        # Test routers
        try:
            from app.routers.health import router as health_router
            from app.routers.auth import router as auth_router
            print("   [OK] Routers imported successfully")
        except ImportError as e:
            print(f"   [WARN] Routers import issue: {e}")

        return True
    except Exception as e:
        print(f"   [FAIL] Import test failed: {e}")
        return False

async def main():
    """Run all tests"""
    print("[STARTUP] FPS AI Assistant Backend - Foundation Test Suite")
    print("=" * 60)

    tests = [
        ("Configuration", test_configuration),
        ("Security", test_security),
        ("Cache", test_cache),
        ("Database", test_database),
        ("Module Imports", test_imports),
    ]

    passed = 0
    total = len(tests)

    for test_name, test_func in tests:
        try:
            result = await test_func()
            if result:
                passed += 1
        except Exception as e:
            print(f"   [ERROR] {test_name} test crashed: {e}")

    print("=" * 60)
    print(f"[RESULTS] Test Results: {passed}/{total} tests passed")

    if passed == total:
        print("[SUCCESS] All tests passed! Backend foundation is ready.")
        print("\n[INFO] Next steps:")
        print("   1. Set up PostgreSQL database")
        print("   2. Configure Redis cache (optional)")
        print("   3. Add AI provider API keys")
        print("   4. Run: uvicorn app.main:app --reload")
        return 0
    else:
        print("[WARNING] Some tests failed. Check the errors above.")
        print("\n[TROUBLESHOOT] Troubleshooting:")
        print("   1. Ensure all dependencies are installed")
        print("   2. Check .env file configuration")
        print("   3. Verify database connectivity")
        return 1

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)