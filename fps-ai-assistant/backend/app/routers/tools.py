from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from ..core.database import get_db
from ..schemas import tool as tool_schemas
from ..services.tool_service import ToolService

tool_service = ToolService()

router = APIRouter(prefix="/tools", tags=["tools"])

@router.get("/", response_model=List[tool_schemas.AITool])
async def list_tools(db: AsyncSession = Depends(get_db)):
    """List available AI tools"""
    return await tool_service.get_available_tools(db)

@router.post("/", response_model=tool_schemas.AITool)
async def create_tool(
    tool_data: tool_schemas.AIToolCreate,
    db: AsyncSession = Depends(get_db)
):
    """Create a custom tool"""
    return await tool_service.create_tool(db, tool_data)

@router.post("/{tool_id}/execute")
async def execute_tool(
    tool_id: str,
    tool_input: dict,
    db: AsyncSession = Depends(get_db)
):
    """Execute a specific tool"""
    return await tool_service.execute_tool(db, tool_id, tool_input)