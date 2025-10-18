"""
Security utilities for FPS AI Assistant
JWT authentication, encryption, and security middleware
"""

import jwt
from jwt.exceptions import PyJWTError as JWTError
import bcrypt
import secrets
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, Union
import hashlib
import base64
import os
from cryptography.fernet import Fernet
import logging

from .config import settings

logger = logging.getLogger(__name__)

class SecurityManager:
    """Comprehensive security management for the application"""

    def __init__(self):
        # JWT configuration
        self.jwt_secret = settings.JWT_SECRET_KEY
        self.jwt_algorithm = settings.JWT_ALGORITHM
        self.jwt_expiration_hours = settings.JWT_EXPIRATION_HOURS

        # Encryption setup
        self.encryption_key = settings.ENCRYPTION_KEY
        self.fernet = Fernet(self._derive_key(self.encryption_key))

        # Password hashing
        self.bcrypt_rounds = 12

    def _derive_key(self, key: str) -> bytes:
        """Derive encryption key from string"""
        # Use SHA-256 to get 32 bytes from any length string
        key_bytes = key.encode('utf-8')
        derived = hashlib.sha256(key_bytes).digest()
        return base64.urlsafe_b64encode(derived)

    def hash_password(self, password: str) -> str:
        """Hash password using bcrypt"""
        salt = bcrypt.gensalt(rounds=self.bcrypt_rounds)
        hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
        return hashed.decode('utf-8')

    def verify_password(self, password: str, hashed: str) -> bool:
        """Verify password against hash"""
        try:
            return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))
        except Exception as e:
            logger.warning(f"Password verification error: {e}")
            return False

    def create_jwt_token(self, user_id: str, email: str, roles: list = None) -> str:
        """Create JWT access token"""
        if roles is None:
            roles = ["user"]

        expiration = datetime.utcnow() + timedelta(hours=self.jwt_expiration_hours)

        payload = {
            "sub": user_id,  # Subject (user ID)
            "email": email,
            "roles": roles,
            "exp": expiration,
            "iat": datetime.utcnow(),  # Issued at
            "type": "access"
        }

        try:
            token = jwt.encode(payload, self.jwt_secret, algorithm=self.jwt_algorithm)
            return token
        except Exception as e:
            logger.error(f"JWT token creation failed: {e}")
            raise

    def create_refresh_token(self, user_id: str) -> str:
        """Create JWT refresh token"""
        expiration = datetime.utcnow() + timedelta(days=7)  # Refresh tokens last 7 days

        payload = {
            "sub": user_id,
            "exp": expiration,
            "iat": datetime.utcnow(),
            "type": "refresh"
        }

        try:
            token = jwt.encode(payload, self.jwt_secret, algorithm=self.jwt_algorithm)
            return token
        except Exception as e:
            logger.error(f"Refresh token creation failed: {e}")
            raise

    def verify_jwt_token(self, token: str) -> Optional[Dict[str, Any]]:
        """Verify and decode JWT token"""
        try:
            payload = jwt.decode(
                token,
                self.jwt_secret,
                algorithms=[self.jwt_algorithm],
                options={"verify_exp": True}
            )
            return payload
        except JWTError as e:
            logger.warning(f"JWT verification failed: {e}")
            return None
        except Exception as e:
            logger.error(f"JWT verification error: {e}")
            return None

    def encrypt_sensitive_data(self, data: str) -> str:
        """Encrypt sensitive data (API keys, etc.)"""
        try:
            encrypted_data = self.fernet.encrypt(data.encode('utf-8'))
            return encrypted_data.decode('utf-8')
        except Exception as e:
            logger.error(f"Data encryption failed: {e}")
            raise

    def decrypt_sensitive_data(self, encrypted_data: str) -> str:
        """Decrypt sensitive data"""
        try:
            decrypted_data = self.fernet.decrypt(encrypted_data.encode('utf-8'))
            return decrypted_data.decode('utf-8')
        except Exception as e:
            logger.error(f"Data decryption failed: {e}")
            raise

    def generate_secure_token(self, length: int = 32) -> str:
        """Generate cryptographically secure random token"""
        return secrets.token_urlsafe(length)

    def hash_api_key(self, api_key: str) -> str:
        """Hash API key for secure storage"""
        # Use SHA-256 with salt for API key hashing
        salt = secrets.token_hex(16)
        hashed = hashlib.sha256((api_key + salt).encode('utf-8')).hexdigest()
        return f"{salt}:{hashed}"

    def verify_api_key(self, api_key: str, hashed_key: str) -> bool:
        """Verify API key against stored hash"""
        try:
            salt, stored_hash = hashed_key.split(':', 1)
            verify_hash = hashlib.sha256((api_key + salt).encode('utf-8')).hexdigest()
            return verify_hash == stored_hash
        except Exception:
            return False

    def validate_password_strength(self, password: str) -> tuple[bool, str]:
        """Validate password strength requirements"""
        if len(password) < 8:
            return False, "Password must be at least 8 characters long"

        if not any(c.isupper() for c in password):
            return False, "Password must contain at least one uppercase letter"

        if not any(c.islower() for c in password):
            return False, "Password must contain at least one lowercase letter"

        if not any(c.isdigit() for c in password):
            return False, "Password must contain at least one digit"

        if not any(c in "!@#$%^&*()_+-=[]{}|;:,.<>?" for c in password):
            return False, "Password must contain at least one special character"

        return True, "Password is strong"

# Global security manager instance
security_manager = SecurityManager()

# Authentication dependencies for FastAPI

def get_current_user(token: str) -> Optional[Dict[str, Any]]:
    """Extract current user from JWT token"""
    if not token:
        return None

    payload = security_manager.verify_jwt_token(token)
    if not payload:
        return None

    return {
        "user_id": payload.get("sub"),
        "email": payload.get("email"),
        "roles": payload.get("roles", ["user"])
    }

def require_auth(token: str) -> Dict[str, Any]:
    """Require valid authentication token"""
    user = get_current_user(token)
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user

def require_roles(allowed_roles: list[str]):
    """Require specific roles for access"""
    def role_checker(token: str) -> Dict[str, Any]:
        user = require_auth(token)
        user_roles = user.get("roles", [])

        if not any(role in allowed_roles for role in user_roles):
            raise HTTPException(
                status_code=403,
                detail="Insufficient permissions"
            )

        return user
    return role_checker

# Rate limiting for security

class RateLimiter:
    """Simple in-memory rate limiter"""

    def __init__(self):
        self.requests = {}
        self.cleanup_interval = 60  # Cleanup every minute

    def is_allowed(self, identifier: str, limit: int, window_seconds: int) -> bool:
        """Check if request is within rate limit"""
        now = datetime.utcnow()
        window_start = now - timedelta(seconds=window_seconds)

        # Initialize if first request
        if identifier not in self.requests:
            self.requests[identifier] = []

        # Clean old requests
        self.requests[identifier] = [
            req_time for req_time in self.requests[identifier]
            if req_time > window_start
        ]

        # Check limit
        if len(self.requests[identifier]) >= limit:
            return False

        # Add current request
        self.requests[identifier].append(now)
        return True

    def cleanup(self):
        """Clean up old entries"""
        now = datetime.utcnow()
        cutoff = now - timedelta(seconds=self.cleanup_interval)

        for identifier in list(self.requests.keys()):
            self.requests[identifier] = [
                req_time for req_time in self.requests[identifier]
                if req_time > cutoff
            ]

            # Remove empty entries
            if not self.requests[identifier]:
                del self.requests[identifier]

# Global rate limiter instance
rate_limiter = RateLimiter()

# Security utility functions

def sanitize_input(text: str) -> str:
    """Sanitize user input to prevent injection attacks"""
    if not isinstance(text, str):
        return ""

    # Remove potentially dangerous characters
    dangerous_chars = ['<', '>', '"', "'", '&', '\x00', '\r', '\n']
    sanitized = text

    for char in dangerous_chars:
        sanitized = sanitized.replace(char, "")

    return sanitized.strip()

def validate_email(email: str) -> bool:
    """Validate email format"""
    import re

    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def generate_request_id() -> str:
    """Generate unique request ID for tracing"""
    return secrets.token_hex(8)

def mask_sensitive_data(data: str, visible_chars: int = 4) -> str:
    """Mask sensitive data for logging"""
    if len(data) <= visible_chars * 2:
        return "*" * len(data)

    visible_start = data[:visible_chars]
    visible_end = data[-visible_chars:]
    mask_length = len(data) - (visible_chars * 2)

    return f"{visible_start}{'*' * mask_length}{visible_end}"

# Export security components
__all__ = [
    "security_manager",
    "SecurityManager",
    "get_current_user",
    "require_auth",
    "require_roles",
    "rate_limiter",
    "RateLimiter",
    "sanitize_input",
    "validate_email",
    "generate_request_id",
    "mask_sensitive_data"
]