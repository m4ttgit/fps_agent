"""
AI Service for OpenRouter integration
Handles real AI-powered solution generation
"""

import httpx
import json
import os
from typing import List, Dict, Any, Optional
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class AIService:
    def __init__(self):
        self.openrouter_api_key = os.getenv("OPENROUTER_API_KEY", "").strip()
        self.openrouter_base_url = os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1")
        self.default_model = os.getenv("DEFAULT_AI_MODEL", "anthropic/claude-3-haiku")

    async def generate_comprehensive_solution(
        self,
        problems: List[Dict],
        project_id: str
    ) -> Dict[str, Any]:
        """
        Generate a comprehensive AI-powered solution that addresses all problems for a project using OpenRouter API
        """

        if not self.openrouter_api_key:
            logger.warning("OpenRouter API key not found, using fallback mock response")
            return self._get_fallback_solution([p["title"] for p in problems])

        # Construct the prompt for solution generation
        prompt = self._build_solution_prompt([p["title"] for p in problems])

        try:
            # Prepare the API request
            headers = {
                "Authorization": f"Bearer {self.openrouter_api_key}",
                "Content-Type": "application/json",
                "HTTP-Referer": os.getenv("APP_URL", "http://localhost:3000"),
                "X-Title": "FPS AI Assistant"
            }

            payload = {
                "model": self.default_model,
                "messages": [
                    {
                        "role": "system",
                        "content": "You are an expert business consultant and problem-solving AI. Generate practical, actionable solutions."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                "max_tokens": 2000,
                "temperature": 0.7
            }

            # Make the API call
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{self.openrouter_base_url}/chat/completions",
                    headers=headers,
                    json=payload
                )

            if response.status_code == 200:
                result = response.json()
                ai_response = result["choices"][0]["message"]["content"]

                # Parse the AI response into structured solution data
                return self._parse_ai_solution_response(ai_response, [p["title"] for p in problems])
            else:
                logger.error(f"OpenRouter API error: {response.status_code} - {response.text}")
                return self._get_fallback_solution([p["title"] for p in problems])

        except Exception as e:
            logger.error(f"Error calling OpenRouter API: {str(e)}")
            return self._get_fallback_solution([p["title"] for p in problems])

    async def generate_solutions(
        self,
        project_id: str
    ) -> Dict[str, Any]:
        """
        Generate AI-powered solutions based on all identified problems for a project
        """
        # Fetch all problems for the project
        problems = [
            {"id": "prob_001", "title": "Reduce customer churn", "description": "Customers are leaving at an increasing rate."},
            {"id": "prob_002", "title": "Improve customer satisfaction", "description": "Customer satisfaction scores are low."},
            {"id": "prob_003", "title": "Increase revenue", "description": "Revenue growth is stagnating."}
        ]  # Replace with actual database retrieval

        return await self.generate_comprehensive_solution(problems, project_id)

    def _build_solution_prompt(self, problems: List[str]) -> str:
        """Build a comprehensive prompt for solution generation"""

        # Build problems list without f-strings
        problems_list = []
        for i, problem in enumerate(problems, 1):
            problems_list.append(str(i) + ". " + problem)
        problems_text = "\\n".join(problems_list)

        # Simple string concatenation to avoid any f-string issues
        prompt = "Generate a comprehensive, integrated solution that addresses ALL of these business problems together:\\n\\n"
        prompt += problems_text + "\\n\\n"

        prompt += "Provide ONLY a JSON response with this exact structure (no other text):\\n"
        prompt += "{\\n"
        prompt += '    "title": "Clear, comprehensive solution title",\\n'
        prompt += '    "description": "Detailed 4-5 sentence description of the comprehensive solution approach",\\n'
        prompt += '    "category": "comprehensive",\\n'
        prompt += '    "feasibility": {\\n'
        prompt += '        "technical": 8,\\n'
        prompt += '        "financial": 7,\\n'
        prompt += '        "operational": 8,\\n'
        prompt += '        "overall": 8,\\n'
        prompt += '        "reasoning": "Detailed explanation of feasibility across all dimensions"\\n'
        prompt += '    },\\n'
        prompt += '    "impact": {\\n'
        prompt += '        "shortTerm": 7,\\n'
        prompt += '        "longTerm": 9,\\n'
        prompt += '        "scope": "organization",\\n'
        prompt += '        "metrics": ["Overall efficiency improvement", "Problem resolution rate", "Cost savings", "Team productivity"]\\n'
        prompt += '    },\\n'
        prompt += '    "effort": {\\n'
        prompt += '        "time": 12,\\n'
        prompt += '        "resources": 3,\\n'
        prompt += '        "cost": 25000,\\n'
        prompt += '        "complexity": "high"\\n'
        prompt += '    },\\n'
        prompt += '    "actionPlan": [\\n'
        prompt += '        {\\n'
        prompt += '            "description": "Phase 1: Assessment and Planning - Conduct comprehensive analysis of all problems and current state",\\n'
        prompt += '            "assignee": "Project Manager",\\n'
        prompt += '            "estimatedHours": 40,\\n'
        prompt += '            "dependencies": []\\n'
        prompt += '        },\\n'
        prompt += '        {\\n'
        prompt += '            "description": "Phase 2: Solution Design - Develop integrated solution architecture addressing all problems",\\n'
        prompt += '            "assignee": "Solution Architect",\\n'
        prompt += '            "estimatedHours": 60,\\n'
        prompt += '            "dependencies": ["Phase 1"]\\n'
        prompt += '        },\\n'
        prompt += '        {\\n'
        prompt += '            "description": "Phase 3: Implementation - Execute the solution in phases with testing",\\n'
        prompt += '            "assignee": "Implementation Team",\\n'
        prompt += '            "estimatedHours": 120,\\n'
        prompt += '            "dependencies": ["Phase 2"]\\n'
        prompt += '        },\\n'
        prompt += '        {\\n'
        prompt += '            "description": "Phase 4: Monitoring and Optimization - Track metrics and optimize performance",\\n'
        prompt += '            "assignee": "Operations Team",\\n'
        prompt += '            "estimatedHours": 80,\\n'
        prompt += '            "dependencies": ["Phase 3"]\\n'
        prompt += '        }\\n'
        prompt += '    ],\\n'
        prompt += '    "risks": [\\n'
        prompt += '        {\\n'
        prompt += '            "description": "Integration complexity may cause delays in implementation",\\n'
        prompt += '            "probability": "high",\\n'
        prompt += '            "impact": "medium",\\n'
        prompt += '            "mitigation": "Use modular approach and conduct thorough testing at each phase"\\n'
        prompt += '        },\\n'
        prompt += '        {\\n'
        prompt += '            "description": "Resource constraints may affect timeline",\\n'
        prompt += '            "probability": "medium",\\n'
        prompt += '"impact": "high",\\n'
        prompt += '            "mitigation": "Secure additional resources early and prioritize critical path items"\\n'
        prompt += '        },\\n'
        prompt += '        {\\n'
        prompt += '            "description": "Resistance to change from team members",\\n'
        prompt += '            "probability": "medium",\\n'
        prompt += '            "impact": "medium",\\n'
        prompt += '            "mitigation": "Implement change management program with training and communication"\\n'
        prompt += '        }\\n'
        prompt += '    ]\\n'
        prompt += '}\\n'

        return prompt

    def _parse_ai_solution_response(self, ai_response: str, problems: List[str]) -> Dict[str, Any]:
        """Parse AI response into structured solution format"""

        try:
            # Try to extract JSON from the response
            json_start = ai_response.find('{')
            json_end = ai_response.rfind('}') + 1

            if json_start >= 0 and json_end > json_start:
                json_str = ai_response[json_start:json_end]
                solution_data = json.loads(json_str)

                # Ensure required fields are present
                solution_data.setdefault("status", "proposed")
                solution_data.setdefault("id", f"sol_{datetime.now().strftime('%Y%m%d_%H%M%S')}")
                solution_data.setdefault("projectId", "default")
                solution_data.setdefault("createdAt", datetime.now().isoformat())
                solution_data.setdefault("updatedAt", datetime.now().isoformat())

                # Ensure risks have required fields
                solution_data.setdefault("risks", [])
                for risk in solution_data.get("risks", []):
                    risk.setdefault("id", f"risk_{datetime.now().strftime('%Y%m%d_%H%M%S')}")
                    risk.setdefault("probability", "medium")
                    risk.setdefault("impact", "medium")
                    risk.setdefault("mitigation", "To be determined")

                # Ensure actionPlan have required fields
                solution_data.setdefault("actionPlan", [])
                for action in solution_data.get("actionPlan", []):
                    action.setdefault("id", f"action_{datetime.now().strftime('%Y%m%d_%H%M%S')}")
                    action.setdefault("status", "pending")
                    action.setdefault("dependencies", [])
                    action.setdefault("estimatedHours", 0)

                return {
                    "success": True,
                    "data": solution_data,
                    "message": f"Generated comprehensive AI-powered solution addressing all {len(problems)} problems"
                }
            else:
                # Fallback if JSON parsing fails
                return self._get_fallback_solution(problems)

        except json.JSONDecodeError:
            logger.error("Failed to parse AI response as JSON")
            return self._get_fallback_solution(problems)

    def _get_fallback_solution(self, problems: List[str]) -> Dict[str, Any]:
        """Provide a basic fallback solution when AI is unavailable"""

        return {
            "success": True,
            "data": {
                "id": f"sol_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
                "title": "Comprehensive AI-Generated Solution (Limited Mode)",
                "description": f"Comprehensive solution approach addressing all {len(problems)} identified problems. Note: AI service unavailable - using structured problem-solving methodology with detailed implementation phases.",
                "category": "comprehensive",
                "feasibility": {
                    "technical": 7.0,
                    "financial": 6.0,
                    "operational": 8.0,
                    "overall": 7.0,
                    "reasoning": "Standard business process improvement approach when AI services are unavailable."
                },
                "impact": {
                    "shortTerm": 6.0,
                    "longTerm": 8.0,
                    "scope": "team",
                    "metrics": ["Process efficiency", "Problem resolution time"]
                },
                "effort": {
                    "time": 4,
                    "resources": 2,
                    "cost": 5000,
                    "complexity": "low"
                },
                "risks": [
                    {
                        "id": "risk_fallback_001",
                        "description": "Limited AI assistance may result in less innovative solutions",
                        "probability": "low",
                        "impact": "low",
                        "mitigation": "Apply structured problem-solving frameworks and seek peer review"
                    }
                ],
                "actionPlan": [
                    {
                        "id": "action_fallback_001",
                        "description": "Phase 1: Comprehensive Problem Analysis - Assess all identified problems and their interdependencies",
                        "assignee": "Project Manager",
                        "estimatedHours": 20,
                        "dependencies": []
                    },
                    {
                        "id": "action_fallback_002",
                        "description": "Phase 2: Solution Development - Design integrated solutions addressing all problems",
                        "assignee": "Solution Architect",
                        "estimatedHours": 40,
                        "dependencies": ["action_fallback_001"]
                    },
                    {
                        "id": "action_fallback_003",
                        "description": "Phase 3: Implementation Planning - Create detailed implementation roadmap",
                        "assignee": "Implementation Team",
                        "estimatedHours": 30,
                        "dependencies": ["action_fallback_002"]
                    },
                    {
                        "id": "action_fallback_004",
                        "description": "Phase 4: Execution and Monitoring - Implement solutions with ongoing monitoring",
                        "assignee": "Operations Team",
                        "estimatedHours": 60,
                        "dependencies": ["action_fallback_003"]
                    }
                ],
                "status": "proposed",
                "projectId": "default",
                "createdAt": datetime.now().isoformat(),
                "updatedAt": datetime.now().isoformat()
            },
            "message": f"Generated comprehensive fallback solution addressing all {len(problems)} problems (AI unavailable)"
        }

    async def test_connection(self) -> Dict[str, Any]:
        """Test the AI service connection"""

        if not self.openrouter_api_key:
            return {
                "status": "error",
                "message": "OpenRouter API key not configured"
            }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    f"{self.openrouter_base_url}/models",
                    headers={"Authorization": f"Bearer {self.openrouter_api_key}"}
                )

            if response.status_code == 200:
                return {
                    "status": "success",
                    "message": "AI service connection successful"
                }
            else:
                return {
                    "status": "error",
                    "message": f"AI service error: {response.status_code}"
                }

        except Exception as e:
            return {
                "status": "error",
                "message": f"Connection failed: {str(e)}"
            }
