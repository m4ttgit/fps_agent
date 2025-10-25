"""
Configuration Management Router
Handles AI model selection, API key management, and system configuration
"""

import os
import json
import logging
import httpx
from typing import Dict, List, Any, Optional
from pathlib import Path
from datetime import datetime

from fastapi import APIRouter, HTTPException, Form, File, UploadFile
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router = APIRouter()


class AIModelConfig(BaseModel):
    """AI Model configuration schema"""
    provider: str  # 'google', 'openai', 'anthropic', 'openrouter'
    model_name: str
    model_type: str  # 'text', 'vision', 'embedding'
    display_name: str
    description: str
    recommended: bool = False


class APIKeyConfig(BaseModel):
    """API Key configuration schema"""
    provider: str
    key_name: str
    display_name: str
    description: str
    required: bool = True
    configured: bool = False


class ConfigurationResponse(BaseModel):
    """Configuration response schema"""
    models: List[AIModelConfig]
    api_keys: List[APIKeyConfig]
    current_settings: Dict[str, Any]
    last_updated: str


# Available AI Models Configuration
AVAILABLE_MODELS = [
    # Google Gemini Models
    AIModelConfig(
        provider="google",
        model_name="gemini-pro",
        model_type="text",
        display_name="Gemini Pro",
        description="Google's latest text generation model for document analysis",
        recommended=True
    ),
    AIModelConfig(
        provider="google",
        model_name="gemini-1.5-pro",
        model_type="text",
        display_name="Gemini 1.5 Pro",
        description="Advanced Gemini model with larger context window",
        recommended=False
    ),
    AIModelConfig(
        provider="google",
        model_name="gemini-pro-vision",
        model_type="vision",
        display_name="Gemini Pro Vision",
        description="Gemini's vision model for image document processing",
        recommended=True
    ),
    AIModelConfig(
        provider="google",
        model_name="text-embedding-004",
        model_type="embedding",
        display_name="Text Embedding 004",
        description="Google's latest embedding model for semantic search",
        recommended=True
    ),

    # OpenAI Models (via OpenRouter)
    AIModelConfig(
        provider="openai",
        model_name="gpt-4",
        model_type="text",
        display_name="GPT-4",
        description="OpenAI's most capable model for complex analysis",
        recommended=False
    ),
    AIModelConfig(
        provider="openai",
        model_name="gpt-3.5-turbo",
        model_type="text",
        display_name="GPT-3.5 Turbo",
        description="Fast and cost-effective OpenAI model",
        recommended=False
    ),

    # Anthropic Models (via OpenRouter)
    AIModelConfig(
        provider="anthropic",
        model_name="claude-3-haiku",
        model_type="text",
        display_name="Claude 3 Haiku",
        description="Anthropic's fast and efficient model",
        recommended=False
    ),
    AIModelConfig(
        provider="anthropic",
        model_name="claude-3-sonnet",
        model_type="text",
        display_name="Claude 3 Sonnet",
        description="Anthropic's balanced performance model",
        recommended=False
    ),
]

# API Key Requirements
REQUIRED_API_KEYS = [
    APIKeyConfig(
        provider="google",
        key_name="GOOGLE_AI_API_KEY",
        display_name="Google AI API Key",
        description="Required for Gemini AI models (document processing, embeddings)",
        required=True
    ),
    APIKeyConfig(
        provider="openrouter",
        key_name="OPENROUTER_API_KEY",
        display_name="OpenRouter API Key",
        description="Required for multi-provider AI access (OpenAI, Anthropic fallback)",
        required=False
    ),
    APIKeyConfig(
        provider="openai",
        key_name="OPENAI_API_KEY",
        display_name="OpenAI API Key",
        description="Direct OpenAI access (alternative to OpenRouter)",
        required=False
    ),
    APIKeyConfig(
        provider="anthropic",
        key_name="ANTHROPIC_API_KEY",
        display_name="Anthropic API Key",
        description="Direct Anthropic access (alternative to OpenRouter)",
        required=False
    ),
]


async def fetch_openrouter_models() -> List[AIModelConfig]:
    """
    Fetch available models from OpenRouter API

    Returns:
        List of AI models from OpenRouter
    """
    try:
        openrouter_api_key = os.getenv("OPENROUTER_API_KEY", "").strip()
        if not openrouter_api_key:
            logger.warning("OpenRouter API key not configured")
            return []

        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                "https://openrouter.ai/api/v1/models",
                headers={"Authorization": f"Bearer {openrouter_api_key}"}
            )

        if response.status_code == 200:
            data = response.json()
            models = []

            for model_data in data.get("data", []):
                # Determine model type based on architecture
                architecture = model_data.get("architecture", {})
                modality = architecture.get("modality", "text->text")
                input_modalities = architecture.get("input_modalities", ["text"])
                output_modalities = architecture.get("output_modalities", ["text"])

                # Determine model type based on capabilities
                if "image" in input_modalities and "text" in output_modalities:
                    if "vision" not in [m.model_type for m in models if m.provider == "openrouter"]:
                        model_type = "vision"
                    else:
                        continue  # Skip duplicate vision models
                elif "embedding" in modality.lower() or "embedding" in model_data.get("id", "").lower():
                    model_type = "embedding"
                else:
                    model_type = "text"

                # Only add if we don't already have this model type from OpenRouter
                existing_types = [m.model_type for m in models if m.provider == "openrouter"]
                if model_type not in existing_types or model_type == "text":
                    models.append(AIModelConfig(
                        provider="openrouter",
                        model_name=model_data["id"],
                        model_type=model_type,
                        display_name=model_data["name"],
                        description=model_data.get("description", ""),
                        recommended=False  # OpenRouter models are not pre-recommended
                    ))

            logger.info(f"Fetched {len(models)} models from OpenRouter")
            return models
        else:
            logger.error(f"OpenRouter API error: {response.status_code}")
            return []

    except Exception as e:
        logger.error(f"Error fetching OpenRouter models: {str(e)}")
        return []


async def fetch_google_models() -> List[AIModelConfig]:
    """
    Fetch available models from Google AI API

    Returns:
        List of AI models from Google AI
    """
    try:
        google_api_key = os.getenv("GOOGLE_AI_API_KEY", "").strip()
        if not google_api_key:
            logger.warning("Google AI API key not configured")
            return []

        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                f"https://generativelanguage.googleapis.com/v1beta/models?key={google_api_key}"
            )

        if response.status_code == 200:
            data = response.json()
            models = []

            for model_data in data.get("models", []):
                model_name = model_data["name"].split("/")[-1]  # Extract model name from full path

                # Map Google model names to our expected types
                if "vision" in model_name.lower():
                    model_type = "vision"
                elif "embedding" in model_name.lower() or "text-embedding" in model_name.lower():
                    model_type = "embedding"
                else:
                    model_type = "text"

                models.append(AIModelConfig(
                    provider="google",
                    model_name=model_name,
                    model_type=model_type,
                    display_name=model_data.get("displayName", model_name),
                    description=model_data.get("description", ""),
                    recommended="gemini-pro" in model_name or "text-embedding-004" in model_name
                ))

            logger.info(f"Fetched {len(models)} models from Google AI")
            return models
        else:
            logger.error(f"Google AI API error: {response.status_code}")
            return []

    except Exception as e:
        logger.error(f"Error fetching Google AI models: {str(e)}")
        return []


async def get_dynamic_models() -> List[AIModelConfig]:
    """
    Fetch models dynamically from all configured API providers

    Returns:
        Combined list of models from all available providers
    """
    all_models = []

    # Fetch from OpenRouter
    openrouter_models = await fetch_openrouter_models()
    all_models.extend(openrouter_models)

    # Fetch from Google AI
    google_models = await fetch_google_models()
    all_models.extend(google_models)

    # If no dynamic models available, return static fallback
    if not all_models:
        logger.warning("No dynamic models available, using static fallback")
        return AVAILABLE_MODELS

    # Remove duplicates based on provider and model_name
    unique_models = []
    seen = set()
    for model in all_models:
        key = (model.provider, model.model_name)
        if key not in seen:
            seen.add(key)
            unique_models.append(model)

    logger.info(f"Returning {len(unique_models)} unique dynamic models")
    return unique_models


@router.get("/models", response_model=List[AIModelConfig])
async def get_available_models():
    """
    Get list of available AI models for selection

    Returns:
        List of available AI models with metadata
    """

    try:
        # Try to fetch models dynamically from API providers
        dynamic_models = await get_dynamic_models()

        # If dynamic models are available, return them
        if dynamic_models:
            return dynamic_models
        else:
            # Fallback to static models if no API providers are configured
            logger.info("Using static fallback models")
            return AVAILABLE_MODELS

    except Exception as e:
        logger.error(f"Failed to get available models: {str(e)}")
        # Return static models as final fallback
        logger.info("Falling back to static models due to error")
        return AVAILABLE_MODELS


@router.get("/api-keys", response_model=List[APIKeyConfig])
async def get_api_key_requirements():
    """
    Get API key requirements and current configuration status

    Returns:
        List of required API keys with configuration status
    """

    try:
        # Check which keys are currently configured
        for key_config in REQUIRED_API_KEYS:
            env_value = os.getenv(key_config.key_name)
            key_config.configured = bool(env_value and env_value.strip())

        return REQUIRED_API_KEYS

    except Exception as e:
        logger.error(f"Failed to get API key requirements: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get API keys: {str(e)}")


@router.post("/api-keys")
async def update_api_keys(
    google_ai_api_key: str = Form(None),
    openrouter_api_key: str = Form(None),
    openai_api_key: str = Form(None),
    anthropic_api_key: str = Form(None)
):
    """
    Update API keys in environment configuration

    Args:
        google_ai_api_key: Google AI API key
        openrouter_api_key: OpenRouter API key
        openai_api_key: OpenAI API key
        anthropic_api_key: Anthropic API key

    Returns:
        Success confirmation
    """

    try:
        # Validate that at least one key is provided
        keys_provided = any([google_ai_api_key, openrouter_api_key, openai_api_key, anthropic_api_key])
        if not keys_provided:
            raise HTTPException(status_code=400, detail="At least one API key must be provided")

        # Update .env file
        env_file = Path(".env")
        env_vars = {}

        # Read existing .env file if it exists
        if env_file.exists():
            with open(env_file, 'r') as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith('#') and '=' in line:
                        key, value = line.split('=', 1)
                        env_vars[key] = value

        # Update with new values (only if provided)
        if google_ai_api_key is not None:
            env_vars["GOOGLE_AI_API_KEY"] = google_ai_api_key
        if openrouter_api_key is not None:
            env_vars["OPENROUTER_API_KEY"] = openrouter_api_key
        if openai_api_key is not None:
            env_vars["OPENAI_API_KEY"] = openai_api_key
        if anthropic_api_key is not None:
            env_vars["ANTHROPIC_API_KEY"] = anthropic_api_key

        # Write back to .env file
        with open(env_file, 'w') as f:
            for key, value in env_vars.items():
                f.write(f"{key}={value}\n")

        # Reload environment variables
        for key, value in env_vars.items():
            os.environ[key] = value

        logger.info("API keys updated successfully")

        return {
            "success": True,
            "message": "API keys updated successfully. Please restart the server for changes to take effect.",
            "updated_keys": [
                key for key, value in {
                    "GOOGLE_AI_API_KEY": google_ai_api_key,
                    "OPENROUTER_API_KEY": openrouter_api_key,
                    "OPENAI_API_KEY": openai_api_key,
                    "ANTHROPIC_API_KEY": anthropic_api_key
                }.items() if value is not None
            ]
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update API keys: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update API keys: {str(e)}")


@router.post("/models/select")
async def select_ai_models(
    text_model: str = Form(...),
    vision_model: str = Form(...),
    embedding_model: str = Form(...)
):
    """
    Select and configure AI models for the application

    Args:
        text_model: Selected text generation model
        vision_model: Selected vision model
        embedding_model: Selected embedding model

    Returns:
        Success confirmation with selected models
    """

    try:
        # Get dynamic models to validate against
        dynamic_models = await get_dynamic_models()
        available_model_names = [model.model_name for model in dynamic_models]

        # If no dynamic models available, fall back to static validation
        if not available_model_names:
            available_model_names = [model.model_name for model in AVAILABLE_MODELS]

        if text_model not in available_model_names:
            raise HTTPException(status_code=400, detail=f"Invalid text model: {text_model}")

        if vision_model not in available_model_names:
            raise HTTPException(status_code=400, detail=f"Invalid vision model: {vision_model}")

        if embedding_model not in available_model_names:
            raise HTTPException(status_code=400, detail=f"Invalid embedding model: {embedding_model}")

        # Update configuration (could be stored in database or config file)
        # For now, we'll store in a JSON config file
        config_data = {
            "text_model": text_model,
            "vision_model": vision_model,
            "embedding_model": embedding_model,
            "updated_at": datetime.utcnow().isoformat(),
            "updated_by": "admin"  # In production, get from auth token
        }

        config_file = Path("ai_config.json")
        with open(config_file, 'w') as f:
            json.dump(config_data, f, indent=2)

        logger.info(f"AI models updated: text={text_model}, vision={vision_model}, embedding={embedding_model}")

        return {
            "success": True,
            "message": "AI models updated successfully",
            "selected_models": {
                "text_model": text_model,
                "vision_model": vision_model,
                "embedding_model": embedding_model
            }
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update AI models: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update AI models: {str(e)}")


@router.get("/current")
async def get_current_configuration():
    """
    Get current AI configuration and model settings

    Returns:
        Current configuration status
    """

    try:
        # Check API key status
        api_key_status = {}
        for key_config in REQUIRED_API_KEYS:
            env_value = os.getenv(key_config.key_name)
            api_key_status[key_config.key_name] = {
                "configured": bool(env_value and env_value.strip()),
                "provider": key_config.provider,
                "display_name": key_config.display_name
            }

        # Check current model configuration
        config_file = Path("ai_config.json")
        model_config = {}
        if config_file.exists():
            with open(config_file, 'r') as f:
                model_config = json.load(f)

        # Get current environment settings
        current_settings = {
            "google_ai_key_configured": bool(os.getenv("GOOGLE_AI_API_KEY")),
            "openrouter_key_configured": bool(os.getenv("OPENROUTER_API_KEY")),
            "openai_key_configured": bool(os.getenv("OPENAI_API_KEY")),
            "anthropic_key_configured": bool(os.getenv("ANTHROPIC_API_KEY")),
            "selected_models": model_config,
            "environment": os.getenv("ENVIRONMENT", "development")
        }

        return {
            "api_keys": api_key_status,
            "models": model_config,
            "current_settings": current_settings,
            "last_updated": model_config.get("updated_at", "Never")
        }

    except Exception as e:
        logger.error(f"Failed to get current configuration: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get configuration: {str(e)}")


@router.post("/test-models")
async def test_selected_models():
    """
    Test the currently selected AI models

    Returns:
        Test results for each configured model
    """

    try:
        # This would test actual API connections
        # For now, return mock results

        test_results = {
            "google_gemini": {
                "status": "pending_approval",
                "message": "API testing requires explicit permission",
                "models_tested": ["gemini-pro", "gemini-pro-vision", "text-embedding-004"]
            },
            "openrouter": {
                "status": "pending_approval",
                "message": "OpenRouter testing requires API key configuration",
                "models_tested": ["gpt-4", "claude-3-haiku"]
            }
        }

        return {
            "test_timestamp": datetime.utcnow().isoformat(),
            "results": test_results,
            "note": "Actual API testing requires permission and valid API keys"
        }

    except Exception as e:
        logger.error(f"Model testing failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Model testing failed: {str(e)}")


@router.get("/providers")
async def get_ai_providers():
    """
    Get information about available AI providers

    Returns:
        List of AI providers with their capabilities
    """

    providers = [
        {
            "id": "google",
            "name": "Google AI (Gemini)",
            "description": "Google's Gemini AI models for text, vision, and embeddings",
            "models": {
                "text": ["gemini-pro", "gemini-1.5-pro"],
                "vision": ["gemini-pro-vision"],
                "embedding": ["text-embedding-004"]
            },
            "recommended": True,
            "setup_guide": "Get API key from Google AI Studio"
        },
        {
            "id": "openrouter",
            "name": "OpenRouter",
            "description": "Unified API for multiple AI providers (OpenAI, Anthropic, etc.)",
            "models": {
                "text": ["gpt-4", "gpt-3.5-turbo", "claude-3-haiku", "claude-3-sonnet"],
                "vision": ["gpt-4-vision"],
                "embedding": ["text-embedding-ada-002"]
            },
            "recommended": False,
            "setup_guide": "Get API key from OpenRouter"
        },
        {
            "id": "openai",
            "name": "OpenAI",
            "description": "Direct OpenAI API access",
            "models": {
                "text": ["gpt-4", "gpt-3.5-turbo"],
                "vision": ["gpt-4-vision"],
                "embedding": ["text-embedding-ada-002"]
            },
            "recommended": False,
            "setup_guide": "Get API key from OpenAI Platform"
        },
        {
            "id": "anthropic",
            "name": "Anthropic",
            "description": "Direct Anthropic API access for Claude models",
            "models": {
                "text": ["claude-3-haiku", "claude-3-sonnet"],
                "vision": [],
                "embedding": []
            },
            "recommended": False,
            "setup_guide": "Get API key from Anthropic Console"
        }
    ]

    return providers