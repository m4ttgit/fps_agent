from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime

class AIAgentBase(BaseModel):
    name: str
    description: Optional[str] = None
    system_prompt: str
    model_id: str
    provider_id: str
    settings: Dict[str, Any] = {}
    capabilities: List[str] = []

class AIAgentCreate(AIAgentBase):
    pass

class AIAgentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    system_prompt: Optional[str] = None
    model_id: Optional[str] = None
    provider_id: Optional[str] = None
    settings: Optional[Dict[str, Any]] = None
    capabilities: Optional[List[str]] = None
    is_active: Optional[bool] = None

class AIAgent(AIAgentBase):
    id: str
    created_by: str
    created_at: datetime
    updated_at: datetime
    is_active: bool

    class Config:
        from_attributes = True