"""
Authentication router for FPS AI Assistant
Google OAuth integration and JWT token management
"""

from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
import httpx
import secrets
import uuid
from datetime import datetime, timedelta
from typing import Dict, Any, Optional

from ..core.database import get_db
from ..core.security import security_manager, get_current_user, require_auth
from ..core.config import settings
from ..models.user import User

router = APIRouter()
security = HTTPBearer()

@router.get("/google", summary="Initiate Google OAuth")
async def google_login():
    """Initiate Google OAuth login flow"""
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=500,
            detail="Google OAuth not configured"
        )

    # Generate state parameter for security
    state = secrets.token_urlsafe(32)

    # Google OAuth URL
    google_auth_url = (
        f"https://accounts.google.com/o/oauth2/v2/auth?"
        f"client_id={settings.GOOGLE_CLIENT_ID}&"
        f"redirect_uri={settings.API_BASE_URL}/api/auth/google/callback&"
        f"response_type=code&"
        f"scope=openid%20email%20profile&"
        f"state={state}&"
        f"access_type=offline"
    )

    return {
        "auth_url": google_auth_url,
        "state": state
    }

@router.get("/google/callback", summary="Google OAuth Callback")
async def google_callback(
    code: str,
    state: str,
    db: AsyncSession = Depends(get_db)
):
    """Handle Google OAuth callback and create/update user"""
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=500,
            detail="Google OAuth not configured"
        )

    try:
        # Exchange code for tokens
        token_data = await exchange_code_for_tokens(code)

        # Get user info from Google
        user_info = await get_google_user_info(token_data["access_token"])

        # Create or update user in database
        user = await create_or_update_user(db, user_info)

        # Generate JWT tokens
        access_token = security_manager.create_jwt_token(
            user_id=user.id,
            email=user.email,
            roles=["user"]  # Could be extended with role management
        )

        refresh_token = security_manager.create_refresh_token(user.id)

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": settings.JWT_EXPIRATION_HOURS * 3600,
            "user": user.to_dict()
        }

    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"OAuth authentication failed: {str(e)}"
        )

@router.post("/refresh", summary="Refresh Access Token")
async def refresh_token(
    refresh_token: str,
    db: AsyncSession = Depends(get_db)
):
    """Refresh JWT access token using refresh token"""
    try:
        # Verify refresh token
        payload = security_manager.verify_jwt_token(refresh_token)
        if not payload or payload.get("type") != "refresh":
            raise HTTPException(
                status_code=401,
                detail="Invalid refresh token"
            )

        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=401,
                detail="Invalid refresh token payload"
            )

        # Get user from database
        result = await db.execute(
            "SELECT * FROM users WHERE id = :user_id AND is_active = true",
            {"user_id": user_id}
        )
        user = result.fetchone()

        if not user:
            raise HTTPException(
                status_code=401,
                detail="User not found or inactive"
            )

        # Generate new access token
        access_token = security_manager.create_jwt_token(
            user_id=user_id,
            email=user.email,
            roles=["user"]
        )

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": settings.JWT_EXPIRATION_HOURS * 3600
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=401,
            detail="Token refresh failed"
        )

@router.get("/me", summary="Get Current User")
async def get_me(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get current authenticated user information"""
    token = credentials.credentials
    user_data = get_current_user(token)

    if not user_data:
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token"
        )

    return {
        "user": user_data,
        "authenticated": True
    }

@router.post("/logout", summary="Logout User")
async def logout(
    refresh_token: str,
    db: AsyncSession = Depends(get_db)
):
    """Logout user (client-side should discard tokens)"""
    # In a production system, you might want to maintain a blacklist
    # of refresh tokens. For now, we rely on token expiration.

    return {
        "message": "Logged out successfully",
        "timestamp": datetime.utcnow().isoformat()
    }

# Helper functions

async def exchange_code_for_tokens(code: str) -> Dict[str, Any]:
    """Exchange authorization code for access and refresh tokens"""
    token_url = "https://oauth2.googleapis.com/token"

    data = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "client_secret": settings.GOOGLE_CLIENT_SECRET,
        "code": code,
        "grant_type": "authorization_code",
        "redirect_uri": f"{settings.API_BASE_URL}/api/auth/google/callback"
    }

    async with httpx.AsyncClient() as client:
        response = await client.post(token_url, data=data)

        if response.status_code != 200:
            raise HTTPException(
                status_code=400,
                detail="Failed to exchange code for tokens"
            )

        return response.json()

async def get_google_user_info(access_token: str) -> Dict[str, Any]:
    """Get user information from Google using access token"""
    userinfo_url = "https://www.googleapis.com/oauth2/v2/userinfo"

    headers = {"Authorization": f"Bearer {access_token}"}

    async with httpx.AsyncClient() as client:
        response = await client.get(userinfo_url, headers=headers)

        if response.status_code != 200:
            raise HTTPException(
                status_code=400,
                detail="Failed to get user information from Google"
            )

        return response.json()

async def create_or_update_user(db: AsyncSession, user_info: Dict[str, Any]) -> User:
    """Create new user or update existing user from Google info"""
    email = user_info.get("email")
    google_id = user_info.get("id")
    name = user_info.get("name")
    avatar_url = user_info.get("picture")

    if not email or not google_id:
        raise HTTPException(
            status_code=400,
            detail="Invalid user information from Google"
        )

    # Check if user exists by Google ID
    result = await db.execute(
        "SELECT * FROM users WHERE google_id = :google_id",
        {"google_id": google_id}
    )
    existing_user = result.fetchone()

    if existing_user:
        # Update existing user
        await db.execute(
            """
            UPDATE users
            SET name = :name, avatar_url = :avatar_url, email_verified = true, updated_at = :updated_at
            WHERE google_id = :google_id
            """,
            {
                "name": name,
                "avatar_url": avatar_url,
                "updated_at": datetime.utcnow(),
                "google_id": google_id
            }
        )
        await db.commit()

        # Fetch updated user
        result = await db.execute(
            "SELECT * FROM users WHERE google_id = :google_id",
            {"google_id": google_id}
        )
        return result.fetchone()
    else:
        # Create new user
        new_user = User(
            id=str(uuid.uuid4()),
            email=email,
            name=name,
            avatar_url=avatar_url,
            google_id=google_id,
            email_verified=True,
            is_active=True
        )

        db.add(new_user)
        await db.commit()
        await db.refresh(new_user)

        return new_user