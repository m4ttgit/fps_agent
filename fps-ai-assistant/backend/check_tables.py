#!/usr/bin/env python3
import asyncio
import sys
import os

# Add the app directory to Python path
sys.path.append(os.path.join(os.path.dirname(__file__), 'app'))

from core.database import engine
from sqlalchemy import text

async def check_tables():
    """Check what tables exist in the database"""
    print("Checking database tables...")

    try:
        async with engine.begin() as conn:
            result = await conn.execute(text("SELECT name FROM sqlite_master WHERE type='table';"))
            tables = result.fetchall()

            if tables:
                print(f"Found {len(tables)} tables:")
                for table in tables:
                    print(f"  - {table[0]}")
            else:
                print("No tables found in database")

    except Exception as e:
        print(f"Error checking tables: {e}")

if __name__ == "__main__":
    asyncio.run(check_tables())