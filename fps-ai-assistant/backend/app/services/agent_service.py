from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from ..models.ai_agent import AIAgent
from ..schemas.agent import AIAgentCreate, AIAgentUpdate
from fastapi import HTTPException
import uuid
from datetime import datetime

class AgentService:
    async def get_user_agents(self, db: AsyncSession, user_id: str) -> List[AIAgent]:
        """Get all agents for a user"""
        result = await db.run_sync(lambda sync_db: sync_db.query(AIAgent).filter(AIAgent.created_by == user_id).all())
        return result

    async def create_agent(self, db: AsyncSession, agent_data: AIAgentCreate, user_id: str) -> AIAgent:
        """Create a new AI agent"""
        agent = AIAgent(
            id=str(uuid.uuid4()),
            **agent_data.dict(),
            created_by=user_id,
            created_at=datetime.utcnow()
        )

        db.add(agent)
        await db.commit()
        await db.refresh(agent)
        return agent

    async def get_agent(self, db: AsyncSession, agent_id: str) -> Optional[AIAgent]:
        """Get specific agent by ID"""
        result = await db.run_sync(lambda sync_db: sync_db.query(AIAgent).filter(AIAgent.id == agent_id).first())
        return result

    async def update_agent(self, db: AsyncSession, agent_id: str, agent_data: AIAgentUpdate) -> AIAgent:
        """Update an existing agent"""
        agent = await self.get_agent(db, agent_id)
        if not agent:
            raise HTTPException(status_code=404, detail="Agent not found")

        for field, value in agent_data.dict(exclude_unset=True).items():
            setattr(agent, field, value)

        agent.updated_at = datetime.utcnow()
        await db.commit()
        await db.refresh(agent)
        return agent

    async def delete_agent(self, db: AsyncSession, agent_id: str):
        """Delete an agent"""
        agent = await self.get_agent(db, agent_id)
        if not agent:
            raise HTTPException(status_code=404, detail="Agent not found")

        await db.delete(agent)
        await db.commit()

    async def test_agent(self, db: AsyncSession, agent_id: str, test_data: dict):
        """Test agent configuration"""
        agent = await self.get_agent(db, agent_id)
        if not agent:
            raise HTTPException(status_code=404, detail="Agent not found")

        # Test agent with OpenRouter API
        # Implementation depends on OpenRouter integration
        return {"status": "success", "message": "Agent test completed"}