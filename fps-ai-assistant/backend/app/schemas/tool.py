from pydantic import BaseModel
from typing import Dict, Any, Optional

class AIToolBase(BaseModel):
    name: str
    description: Optional[str] = None
    category: str
    tool_schema: Dict[str, Any]
    implementation: str

class AIToolCreate(AIToolBase):
    pass

class AITool(AIToolBase):
    id: str
    is_enabled: bool
    created_at: str

    class Config:
        from_attributes = True