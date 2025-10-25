from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from ..core.database import get_db
from ..models import Problem, Fact

# Pydantic models for solutions (defined locally to avoid import issues)
class FeasibilityScore(BaseModel):
    technical: float
    financial: float
    operational: float
    overall: float
    reasoning: str

class ImpactScore(BaseModel):
    shortTerm: float
    longTerm: float
    scope: str
    metrics: List[str]

class EffortScore(BaseModel):
    time: int  # weeks
    resources: int  # people
    cost: float  # dollars
    complexity: str

class Risk(BaseModel):
    id: str
    description: str
    probability: str
    impact: str
    mitigation: str

class ActionItem(BaseModel):
    id: str
    description: str
    assignee: Optional[str] = None
    dueDate: Optional[str] = None
    status: str
    dependencies: List[str]
    estimatedHours: float

class Solution(BaseModel):
    id: str
    title: str
    description: str
    category: str
    feasibility: FeasibilityScore
    impact: ImpactScore
    effort: EffortScore
    risks: List[Risk]
    actionPlan: List[ActionItem]
    status: str
    projectId: str
    createdAt: str
    updatedAt: str
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

# Pydantic models for problems
class Symptom(BaseModel):
    id: str
    description: str
    severity: str
    frequency: str
    source: str

class RootCause(BaseModel):
    id: str
    description: str
    category: str
    evidence: List[str]
    confidence: float

class ProblemModel(BaseModel):
    id: str
    title: str
    description: str
    symptoms: List[Symptom]
    rootCauses: List[RootCause]
    priority: str
    impact: int
    urgency: int
    complexity: int
    status: str
    projectId: str
    createdAt: str
    updatedAt: str

class ProblemResponse(BaseModel):
    success: bool
    data: Optional[ProblemModel] = None
    message: str

@router.post("/", response_model=ProblemResponse)
async def create_problem(problem: ProblemModel, db: AsyncSession = Depends(get_db)):
    """Create a new problem"""
    try:
        # In a real implementation, this would save to database
        problem.createdAt = datetime.now().isoformat()
        problem.updatedAt = datetime.now().isoformat()

        return ProblemResponse(
            success=True,
            data=problem,
            message="Problem created successfully"
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating problem: {str(e)}")

@router.get("/{project_id}", response_model=List[ProblemModel])
async def get_problems(project_id: str, db: AsyncSession = Depends(get_db)):
    """Get all problems for a project"""
    try:
        # Fetch problems from database
        query = text("SELECT * FROM problems WHERE project_id = :project_id")
        result = await db.execute(query, {"project_id": project_id})
        problems = [dict(row) for row in result.fetchall()]
        return problems

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching problems: {str(e)}")

@router.put("/{problem_id}", response_model=ProblemResponse)
async def update_problem(problem_id: str, problem: ProblemModel, db: AsyncSession = Depends(get_db)):
    """Update an existing problem"""
    try:
        # In a real implementation, this would update in database
        problem.updatedAt = datetime.now().isoformat()

        return ProblemResponse(
            success=True,
            data=problem,
            message="Problem updated successfully"
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating problem: {str(e)}")

@router.delete("/{problem_id}")
async def delete_problem(problem_id: str, db: AsyncSession = Depends(get_db)):
    """Delete a problem"""
    try:
        # In a real implementation, this would delete from database
        return {"message": "Problem deleted successfully"}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting problem: {str(e)}")


# Models for proposal aggregation
class ProposalData(BaseModel):
    facts: List[dict]
    problems: List[dict]
    solutions: List[Solution]
    project_id: str

@router.get("/proposal/{project_id}")
async def get_proposal_data(project_id: str, db: AsyncSession = Depends(get_db)):
    """Aggregate facts, problems, and solutions for a project proposal"""
    try:
        # Fetch facts from database
        facts_query = text("SELECT * FROM facts WHERE project_id = :project_id")
        facts_result = await db.execute(facts_query, {"project_id": project_id})
        facts = [dict(row) for row in facts_result.fetchall()]

        # Fetch problems (currently mock, as they are not persisted)
        problems = []  # TODO: Implement problem persistence

        # Fetch solutions using the same mock logic as in solutions.py
        MOCK_SOLUTIONS = [
            {
                "id": "sol_001",
                "title": "Implement AI-Powered Chatbot",
                "description": "Deploy an intelligent chatbot to handle common customer inquiries automatically, reducing response time and improving customer satisfaction.",
                "category": "technology",
                "feasibility": {
                    "technical": 8.5,
                    "financial": 7.0,
                    "operational": 8.0,
                    "overall": 8.0,
                    "reasoning": "Strong technical feasibility with existing AI platforms. Financial cost is moderate. Operational integration requires some training."
                },
                "impact": {
                    "shortTerm": 7.0,
                    "longTerm": 9.0,
                    "scope": "department",
                    "metrics": ["Response time reduction", "Customer satisfaction increase", "Staff workload decrease"]
                },
                "effort": {
                    "time": 8,
                    "resources": 2,
                    "cost": 15000,
                    "complexity": "medium"
                },
                "risks": [
                    {
                        "id": "risk_001",
                        "description": "Chatbot may not handle complex inquiries well",
                        "probability": "medium",
                        "impact": "medium",
                        "mitigation": "Implement fallback to human agents and continuous training of the AI model"
                    }
                ],
                "actionPlan": [
                    {
                        "id": "action_001",
                        "description": "Research and select AI chatbot platform",
                        "assignee": "Tech Lead",
                        "dueDate": "2024-01-15",
                        "status": "pending",
                        "dependencies": [],
                        "estimatedHours": 16
                    },
                    {
                        "id": "action_002",
                        "description": "Configure chatbot with common inquiries",
                        "assignee": "Customer Service Team",
                        "dueDate": "2024-02-01",
                        "status": "pending",
                        "dependencies": ["action_001"],
                        "estimatedHours": 40
                    }
                ],
                "status": "proposed",
                "projectId": "zozk9fjuk",
                "createdAt": "2024-01-01T00:00:00Z",
                "updatedAt": "2024-01-01T00:00:00Z"
            }
        ]

        project_solutions = [
            solution for solution in MOCK_SOLUTIONS
            if solution["projectId"] == project_id
        ]
        solutions = [Solution(**sol) for sol in project_solutions]

        return ProposalData(
            facts=facts,
            problems=problems,
            solutions=solutions,
            project_id=project_id
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error aggregating proposal data: {str(e)}")
