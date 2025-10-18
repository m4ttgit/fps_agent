#!/usr/bin/env python3
"""
Test script for AI integration
Tests the real AI service integration
"""

import asyncio
import os
from app.services.ai_service import AIService

async def test_ai_integration():
    """Test the AI service integration"""

    print("Testing AI Integration...")
    print("=" * 50)

    # Initialize AI service
    ai_service = AIService()

    # Test 1: Check connection
    print("1. Testing AI service connection...")
    try:
        connection_test = await ai_service.test_connection()
        print(f"   Status: {connection_test['status']}")
        print(f"   Message: {connection_test['message']}")

        if connection_test['status'] == 'error':
            print("\nWARNING: AI service not configured properly")
            print("   To fix this:")
            print("   1. Get an OpenRouter API key from https://openrouter.ai/")
            print("   2. Add it to your .env file: OPENROUTER_API_KEY=your_key_here")
            print("   3. Or run with a temporary key: OPENROUTER_API_KEY=your_key python test_ai_integration.py")
            return
    except Exception as e:
        print(f"   ERROR: Connection test failed: {e}")
        return

    print("   SUCCESS: Connection test passed")

    # Test 2: Generate a sample solution
    print("\n2. Testing solution generation...")
    try:
        sample_problems = [
            "Customer churn rate has increased by 15% in the last quarter",
            "Customer support tickets have doubled",
            "Product usage has declined"
        ]

        print(f"   Generating solution for {len(sample_problems)} problems...")
        result = await ai_service.generate_solutions(sample_problems)

        if result['success']:
            solution = result['data']
            print("   SUCCESS: Solution generated successfully!")
            print(f"   Title: {solution['title']}")
            print(f"   Description: {solution['description'][:100]}...")
            print(f"   Category: {solution['category']}")
            print(f"   Feasibility: {solution['feasibility']['overall']}/10")
            print(f"   Impact: {solution['impact']['shortTerm']}/10 short-term")
            print(f"   Cost: ${solution['effort']['cost']}")
            print(f"   Time: {solution['effort']['time']} weeks")
        else:
            print(f"   ERROR: Solution generation failed: {result.get('message')}")

    except Exception as e:
        print(f"   ERROR: Solution generation test failed: {e}")

    # Test 3: Test with different problem types
    print("\n3. Testing with different problem categories...")
    try:
        tech_problems = [
            "Our legacy system is slow and crashes frequently",
            "Data processing takes 4 hours instead of 30 minutes",
            "Integration between systems fails regularly"
        ]

        result = await ai_service.generate_solutions(tech_problems, category="technology")

        if result['success']:
            solution = result['data']
            print(f"   SUCCESS: Tech solution: {solution['title']}")
            print(f"   Category: {solution['category']}")
        else:
            print(f"   ERROR: Tech solution failed: {result.get('message')}")

    except Exception as e:
        print(f"   ERROR: Tech solution test failed: {e}")

    print("\n" + "=" * 50)
    print("AI Integration test completed!")
    print("\nNext steps:")
    print("1. Set up your OpenRouter API key in .env file")
    print("2. Test the solution generation in the web interface")
    print("3. Customize the AI prompts for your specific use case")

if __name__ == "__main__":
    # Check for API key in environment
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        print("WARNING: No OPENROUTER_API_KEY found in environment")
        print("   Set it with: export OPENROUTER_API_KEY=your_key_here")
        print("   Or add it to your .env file")

    asyncio.run(test_ai_integration())