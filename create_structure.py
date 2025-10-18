#!/usr/bin/env python3
import os

# Project structure definition
structure = {
    "fps-ai-assistant": {
        "docs": {},
        "frontend": {
            "src": {
                "app": {
                    "(auth)": {},
                    "dashboard": {},
                    "api": {}
                },
                "components": {
                    "fps": {},
                    "chat": {},
                    "ui": {},
                    "layout": {}
                },
                "lib": {
                    "ai": {
                        "agents": {},
                        "providers": {},
                        "tools": {},
                        "prompts": {}
                    },
                    "db": {},
                    "validations": {},
                    "utils": {}
                },
                "types": {},
                "styles": {}
            },
            "public": {}
        },
        "backend": {
            "app": {
                "core": {},
                "models": {},
                "routers": {},
                "services": {},
                "schemas": {},
                "utils": {}
            }
        },
        "database": {
            "migrations": {},
            "seeds": {}
        },
        "deployment": {
            ".github": {
                "workflows": {}
            }
        },
        "tests": {
            "frontend": {},
            "backend": {},
            "e2e": {}
        }
    }
}

def create_structure(base_path, structure_dict):
    """Recursively create directory structure"""
    for name, contents in structure_dict.items():
        path = os.path.join(base_path, name)
        os.makedirs(path, exist_ok=True)
        create_structure(path, contents)

# Create the structure
base_path = "fps-ai-assistant"
create_structure(base_path, structure)

print(f"[SUCCESS] Project structure created successfully in {base_path}")
print("[INFO] Directory tree:")
for root, dirs, files in os.walk(base_path):
    level = root.replace(base_path, '').count(os.sep)
    indent = ' ' * 2 * level
    print(f"{indent}{os.path.basename(root)}/")
    subindent = ' ' * 2 * (level + 1)
    for file in files:
        print(f"{subindent}{file}")