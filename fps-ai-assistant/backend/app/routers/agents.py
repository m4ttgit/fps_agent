from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from ..core.database import get_db
from ..schemas import agent as agent_schemas
from ..services.agent_service import AgentService

agent_service = AgentService()

router = APIRouter(prefix="/agents", tags=["agents"])

@router.get("/", response_model=List[agent_schemas.AIAgent])
async def list_agents(db: AsyncSession = Depends(get_db)):
    """List all user's AI agents"""
    return await agent_service.get_user_agents(db, "current_user")  # TODO: Get from auth

@router.post("/", response_model=agent_schemas.AIAgent)
async def create_agent(
    agent_data: agent_schemas.AIAgentCreate,
    db: AsyncSession = Depends(get_db)
):
    """Create a new AI agent"""
    return await agent_service.create_agent(db, agent_data, "current_user")  # TODO: Get from auth

@router.get("/{agent_id}", response_model=agent_schemas.AIAgent)
async def get_agent(agent_id: str, db: AsyncSession = Depends(get_db)):
    """Get specific agent details"""
    return await agent_service.get_agent(db, agent_id)

@router.put("/{agent_id}", response_model=agent_schemas.AIAgent)
async def update_agent(
    agent_id: str,
    agent_data: agent_schemas.AIAgentUpdate,
    db: AsyncSession = Depends(get_db)
):
    """Update an existing agent"""
    return await agent_service.update_agent(db, agent_id, agent_data)

@router.delete("/{agent_id}")
async def delete_agent(agent_id: str, db: AsyncSession = Depends(get_db)):
    """Delete an agent"""
    await agent_service.delete_agent(db, agent_id)
    return {"message": "Agent deleted successfully"}

@router.post("/{agent_id}/test")
async def test_agent(
    agent_id: str,
    test_data: dict,
    db: AsyncSession = Depends(get_db)
):
    """Test agent configuration"""
    return await agent_service.test_agent(db, agent_id, test_data)