from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from ..services.ai_service import AIService
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

# Initialize AI service
ai_service = AIService()

# Pydantic models for solutions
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

class GenerateSolutionsRequest(BaseModel):
    projectId: str
    problems: List[str]
    category: Optional[str] = None

class SolutionResponse(BaseModel):
    success: bool
    data: Optional[Solution] = None
    message: str

# Mock data for demonstration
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
        "projectId": "default",
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-01T00:00:00Z"
    }
]

@router.post("/generate", response_model=SolutionResponse)
async def generate_solutions(project_id: str):
    """Generate AI-powered solutions based on all identified problems for a project"""
    try:
        # Fetch all problems for the project
        # In a real implementation, this would fetch from database
        problems = [
            {"id": "prob_001", "title": "Reduce customer churn", "description": "Customers are leaving at an increasing rate."},
            {"id": "prob_002", "title": "Improve customer satisfaction", "description": "Customer satisfaction scores are low."},
            {"id": "prob_003", "title": "Increase revenue", "description": "Revenue growth is stagnating."}
        ]  # Replace with actual database retrieval

        if not problems:
            raise HTTPException(status_code=400, detail="No problems found for this project")

        # Use real AI service to generate a comprehensive solution
        result = await ai_service.generate_comprehensive_solution(
            problems=problems,
            project_id=project_id
        )

        if result["success"]:
            # Ensure project ID is set correctly
            result["data"]["projectId"] = project_id
            return SolutionResponse(success=result["success"], data=Solution(**result["data"]), message=result["message"])
        else:
            raise HTTPException(status_code=500, detail=result.get("message", "AI service error"))

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in generate_solutions: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generating solutions: {str(e)}")

@router.post("/", response_model=SolutionResponse)
async def create_solution(solution: Solution):
    """Create a new custom solution"""
    try:
        # In a real implementation, this would save to database
        solution.createdAt = datetime.now().isoformat()
        solution.updatedAt = datetime.now().isoformat()

        return SolutionResponse(
            success=True,
            data=solution,
            message="Solution created successfully"
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating solution: {str(e)}")

@router.get("/{project_id}", response_model=List[Solution])
async def get_solutions(project_id: str):
    """Get all solutions for a project"""
    try:
        # In a real implementation, this would fetch from database
        # For now, return mock solutions filtered by project
        project_solutions = [
            solution for solution in MOCK_SOLUTIONS
            if solution["projectId"] == project_id
        ]

        return [Solution(**sol) for sol in project_solutions]

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching solutions: {str(e)}")

@router.put("/{solution_id}", response_model=SolutionResponse)
async def update_solution(solution_id: str, solution: Solution):
    """Update an existing solution"""
    try:
        # In a real implementation, this would update in database
        solution.updatedAt = datetime.now().isoformat()

        return SolutionResponse(
            success=True,
            data=solution,
            message="Solution updated successfully"
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating solution: {str(e)}")

@router.delete("/{solution_id}")
async def delete_solution(solution_id: str):
    """Delete a solution"""
    try:
        # In a real implementation, this would delete from database
        return {"message": "Solution deleted successfully"}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting solution: {str(e)}")
