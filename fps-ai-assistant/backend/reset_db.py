#!/usr/bin/env python3
import asyncio
import sys
import os

# Add the app directory to Python path
sys.path.append(os.path.join(os.path.dirname(__file__), 'app'))

from core.database import engine, Base

# Import all models to ensure they are registered with SQLAlchemy
from app.models import User, AIAgent, AIProvider, AITool, AgentTool, Document, DocumentChunk, Fact, Project, Problem

async def reset_db():
    """Reset database by dropping and recreating all tables"""
    print("Resetting database...")

    try:
        async with engine.begin() as conn:
            # Drop all tables
            await conn.run_sync(Base.metadata.drop_all)
            print("Dropped all tables")

            # Recreate all tables
            await conn.run_sync(Base.metadata.create_all)
            print("Recreated all tables")

        print("Database reset successfully")

    except Exception as e:
        print(f"Error resetting database: {e}")

if __name__ == "__main__":
    asyncio.run(reset_db())