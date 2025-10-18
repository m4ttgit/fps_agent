from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Dict, Any
from ..models.ai_tool import AITool
from ..schemas.tool import AIToolCreate
from fastapi import HTTPException
import uuid

class ToolService:
    async def get_available_tools(self, db: AsyncSession) -> List[AITool]:
        """Get all available tools"""
        result = await db.run_sync(lambda sync_db: sync_db.query(AITool).filter(AITool.is_enabled == True).all())
        return result

    async def create_tool(self, db: AsyncSession, tool_data: AIToolCreate) -> AITool:
        """Create a custom tool"""
        tool = AITool(
            id=str(uuid.uuid4()),
            **tool_data.dict()
        )
        db.add(tool)
        await db.commit()
        await db.refresh(tool)
        return tool

    async def execute_tool(self, db: AsyncSession, tool_id: str, tool_input: Dict[str, Any]):
        """Execute a specific tool"""
        tool = await db.run_sync(lambda sync_db: sync_db.query(AITool).filter(AITool.id == tool_id).first())
        if not tool:
            raise HTTPException(status_code=404, detail="Tool not found")

        # Execute tool based on its implementation
        # This would integrate with the actual tool execution engine
        return {"result": "Tool executed successfully", "output": tool_input}