# Project Initialization Guide

## Setting Up the Project Structure

Since Architect mode has limitations on file system operations, this guide provides the exact commands and steps needed to initialize the project when transitioning to Code mode.

### 1. Create Project Structure

Run these commands in sequence to create the complete project structure:

```bash
# Create main project directory
mkdir -p fps-ai-assistant

# Create documentation structure
mkdir -p fps-ai-assistant/docs

# Create frontend structure
mkdir -p fps-ai-assistant/frontend/src/{app/{(auth),dashboard,api},components/{fps,chat,ui,layout},lib/{ai,db,validations,utils},types,styles}
mkdir -p fps-ai-assistant/frontend/public

# Create backend structure
mkdir -p fps-ai-assistant/backend/app/{core,models,routers,services,schemas,utils}
mkdir -p fps-ai-assistant/backend/app/routers
mkdir -p fps-ai-assistant/backend/app/services
mkdir -p fps-ai-assistant/backend/app/schemas

# Create database structure
mkdir -p fps-ai-assistant/database/{migrations,seeds}

# Create deployment structure
mkdir -p fps-ai-assistant/deployment/.github/workflows

# Create testing structure
mkdir -p fps-ai-assistant/tests/{frontend,backend,e2e}
```

### 2. Move Documentation Files

Move the created documentation files to the proper location:

```bash
# Move documentation files
mv architecture-design.md fps-ai-assistant/docs/
mv project-development-guide.md fps-ai-assistant/docs/
mv project-initialization-guide.md fps-ai-assistant/docs/
```

### 3. Initialize Git Repository

```bash
cd fps-ai-assistant
git init
git add .
git commit -m "Initial project structure and documentation"
```

## Next Steps After Structure Creation

### 1. Frontend Initialization

```bash
cd fps-ai-assistant/frontend
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --yes
```

### 2. Backend Initialization

```bash
cd fps-ai-assistant/backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install fastapi uvicorn sqlalchemy alembic python-multipart python-jose[cryptography] passlib[bcrypt] python-dotenv
```

### 3. Package.json Dependencies (Frontend)

Create `fps-ai-assistant/frontend/package.json` with these additional dependencies:

```json
{
  "dependencies": {
    "next": "14.0.0",
    "react": "^18",
    "react-dom": "^18",
    "zustand": "^4.4.0",
    "@tanstack/react-query": "^5.0.0",
    "react-hook-form": "^7.0.0",
    "zod": "^3.0.0",
    "react-dropzone": "^14.0.0",
    "next-auth": "^4.0.0",
    "react-pdf": "^7.0.0",
    "lucide-react": "^0.0.0",
    "@hookform/resolvers": "^3.0.0"
  },
  "devDependencies": {
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "typescript": "^5",
    "tailwindcss": "^3",
    "autoprefixer": "^10",
    "postcss": "^8",
    "eslint": "^8",
    "prettier": "^3",
    "@testing-library/react": "^14",
    "@testing-library/jest-dom": "^6",
    "jest": "^29",
    "cypress": "^13"
  }
}
```

### 4. Python Requirements (Backend)

Create `fps-ai-assistant/backend/requirements.txt`:

```
fastapi==0.104.0
uvicorn[standard]==0.24.0
sqlalchemy==2.0.0
alembic==1.12.0
psycopg2-binary==2.9.0
python-multipart==0.0.6
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
python-dotenv==1.0.0
pydantic==2.5.0
aiofiles==23.0.0
python-docx==1.1.0
PyPDF2==3.0.0
openpyxl==3.1.0
Pillow==10.0.0
reportlab==4.0.0
httpx==0.25.0
chromadb==0.4.0
langchain==0.1.0
```

### 5. Environment Configuration

Create these environment files:

**`fps-ai-assistant/backend/.env.example`:**
```env
# Database
DATABASE_URL=postgresql://user:password@localhost/fps_ai_assistant

# Authentication
SECRET_KEY=your-secret-key-here
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# AI Services
OPENROUTER_API_KEY=your-openrouter-api-key
OPENAI_API_KEY=your-openai-api-key
ANTHROPIC_API_KEY=your-anthropic-api-key

# File Storage
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
```

**`fps-ai-assistant/frontend/.env.example`:**
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXTAUTH_SECRET=your-nextauth-secret
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=your-google-client-id
```

## Development Environment Setup

### 1. Database Setup

```bash
# Install PostgreSQL locally or use Docker
cd fps-ai-assistant/backend
alembic init app/migrations
# Edit app/migrations/env.py and app/migrations/versions initial migration
alembic upgrade head
```

### 2. Start Development Servers

**Backend:**
```bash
cd fps-ai-assistant/backend
source venv/bin/activate  # Windows: venv\Scripts\activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Frontend:**
```bash
cd fps-ai-assistant/frontend
npm install
npm run dev
```

## Project Documentation Structure

After setting up the project structure, ensure these documentation files are in place:

- `fps-ai-assistant/docs/architecture-design.md` - ✅ Complete
- `fps-ai-assistant/docs/project-development-guide.md` - ✅ Complete
- `fps-ai-assistant/docs/project-initialization-guide.md` - This file
- `fps-ai-assistant/docs/api-documentation.md` - To be created
- `fps-ai-assistant/docs/user-guide.md` - To be created

## Transition to Code Mode

When ready to start implementation:

1. Use the `switch_mode` tool to switch to "code" mode
2. Follow the project structure creation commands above
3. Move documentation files to the appropriate locations
4. Begin with Phase 1: Foundation Setup from the development guide

## Quality Assurance Checklist

Before starting implementation, verify:

- [ ] Project structure is created correctly
- [ ] All documentation files are in place
- [ ] Environment files are configured
- [ ] Dependencies are installed
- [ ] Database is set up and migrations run
- [ ] Development servers start successfully
- [ ] Git repository is initialized

This initialization guide ensures a smooth transition from architecture planning to implementation, providing all the necessary commands and configurations to get the project running quickly.