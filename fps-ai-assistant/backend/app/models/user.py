"""
User model for FPS AI Assistant
Optimized for async operations and scalability
"""

from sqlalchemy import Column, String, Boolean, DateTime
from sqlalchemy.orm import relationship, Mapped
from sqlalchemy.sql import func
from typing import Optional, List
import uuid

from .base import Base, TimestampMixin

class User(Base, TimestampMixin):
    """User model for authentication and user management"""

    __tablename__ = "users"

    # Primary key using UUID for scalability
    id: str = Column(
        String,
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True
    )

    # Authentication fields
    email: str = Column(String(255), unique=True, index=True, nullable=False)
    email_verified: bool = Column(Boolean, default=False)

    # Profile fields
    name: Optional[str] = Column(String(255))
    avatar_url: Optional[str] = Column(String(500))

    # OAuth fields
    google_id: Optional[str] = Column(String(255), unique=True, index=True)

    # Account status
    is_active: bool = Column(Boolean, default=True)
    is_superuser: bool = Column(Boolean, default=False)

    # Relationships
    agents = relationship("AIAgent", back_populates="creator")

    # Timestamps (inherited from TimestampMixin)
    # created_at: datetime
    # updated_at: datetime

    def __repr__(self) -> str:
        return f"<User(id={self.id}, email={self.email}, name={self.name})>"

    @property
    def display_name(self) -> str:
        """Get display name for the user"""
        return self.name if self.name else self.email.split('@')[0]

    def to_dict(self) -> dict:
        """Convert user to dictionary for API responses"""
        return {
            "id": self.id,
            "email": self.email,
            "name": self.name,
            "avatar_url": self.avatar_url,
            "email_verified": self.email_verified,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }

    def to_public_dict(self) -> dict:
        """Convert user to public dictionary (without sensitive data)"""
        return {
            "id": self.id,
            "name": self.name,
            "avatar_url": self.avatar_url,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }