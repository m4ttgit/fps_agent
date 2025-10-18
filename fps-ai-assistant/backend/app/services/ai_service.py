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

    async def generate_solutions(
        self,
        problems: List[str],
        context: Optional[str] = None,
        category: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generate real AI-powered solutions using OpenRouter API
        """

        if not self.openrouter_api_key:
            logger.warning("OpenRouter API key not found, using fallback mock response")
            return self._get_fallback_solution(problems)

        # Construct the prompt for solution generation
        prompt = self._build_solution_prompt(problems, context, category)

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
                return self._parse_ai_solution_response(ai_response, problems)
            else:
                logger.error(f"OpenRouter API error: {response.status_code} - {response.text}")
                return self._get_fallback_solution(problems)

        except Exception as e:
            logger.error(f"Error calling OpenRouter API: {str(e)}")
            return self._get_fallback_solution(problems)

    def _build_solution_prompt(self, problems: List[str], context: str = None, category: str = None) -> str:
        """Build a comprehensive prompt for solution generation"""

        # Build problems list without f-strings
        problems_list = []
        for i, problem in enumerate(problems, 1):
            problems_list.append(str(i) + ". " + problem)
        problems_text = "\n".join(problems_list)

        # Simple string concatenation to avoid any f-string issues
        prompt = "Generate a practical solution for these business problems:\n\n"
        prompt += problems_text + "\n\n"

        if context:
            prompt += "Context: " + context + "\n\n"

        if category:
            prompt += "Category: " + category + "\n\n"

        prompt += "Provide ONLY a JSON response with this exact structure (no other text):\n"
        prompt += "{\n"
        prompt += '"title": "Clear solution title",\n'
        prompt += '"description": "2-3 sentence description",\n'
        prompt += '"category": "technology|process|people|strategy",\n'
        prompt += '"feasibility": {\n'
        prompt += '"technical": 8,\n'
        prompt += '"financial": 7,\n'
        prompt += '"operational": 8,\n'
        prompt += '"overall": 8,\n'
        prompt += '"reasoning": "Brief explanation"\n'
        prompt += '},\n'
        prompt += '"impact": {\n'
        prompt += '"shortTerm": 7,\n'
        prompt += '"longTerm": 9,\n'
        prompt += '"scope": "department|organization|team",\n'
        prompt += '"metrics": ["metric1", "metric2"]\n'
        prompt += '},\n'
        prompt += '"effort": {\n'
        prompt += '"time": 8,\n'
        prompt += '"resources": 2,\n'
        prompt += '"cost": 15000,\n'
        prompt += '"complexity": "medium"\n'
        prompt += '},\n'
        prompt += '"actionPlan": [\n'
        prompt += '{\n'
        prompt += '"description": "First step",\n'
        prompt += '"estimatedHours": 16\n'
        prompt += '}\n'
        prompt += '],\n'
        prompt += '"risks": [\n'
        prompt += '{\n'
        prompt += '"description": "Risk description",\n'
        prompt += '"probability": "medium",\n'
        prompt += '"impact": "medium",\n'
        prompt += '"mitigation": "Mitigation strategy"\n'
        prompt += '}\n'
        prompt += ']\n'
        prompt += '}\n'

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

                return {
                    "success": True,
                    "data": solution_data,
                    "message": f"Generated AI-powered solution for {len(problems)} problems"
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
                "title": "AI-Generated Solution (Limited Mode)",
                "description": f"Generated solution approach for {len(problems)} identified problems. Note: AI service unavailable - using structured problem-solving methodology.",
                "category": "process",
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
                        "description": "Analyze problems using structured frameworks",
                        "assignee": "Team Lead",
                        "dueDate": None,
                        "status": "pending",
                        "dependencies": [],
                        "estimatedHours": 8
                    }
                ],
                "status": "proposed",
                "projectId": "default",
                "createdAt": datetime.now().isoformat(),
                "updatedAt": datetime.now().isoformat()
            },
            "message": f"Generated fallback solution for {len(problems)} problems (AI unavailable)"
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