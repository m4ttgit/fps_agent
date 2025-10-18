# FPS AI Assistant - Architecture Design Document

## Overview
A web application implementing the Facts, Problems, Solutions (FPS) model with AI assistance, enabling users to conduct structured critical thinking and decision-making processes through guided Q&A interactions, culminating in professional PDF reports.

## System Architecture

### High-Level Architecture
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Next.js       │    │   FastAPI        │    │   PostgreSQL    │
│   Frontend      │◄──►│   Backend        │◄──►│   Database      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   File Upload   │    │   OpenRouter     │    │   Document      │
│   Processing    │    │   AI APIs        │    │   Parsers       │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Recommended Tech Stack

### Frontend (Next.js)
- **Framework**: Next.js 14+ with App Router
- **Language**: TypeScript for type safety
- **Styling**: Tailwind CSS + shadcn/ui components
- **State Management**: Zustand for client state
- **API Client**: TanStack Query for server state management
- **Forms**: React Hook Form with Zod validation
- **PDF Generation**: React-PDF for client-side PDF preview
- **Authentication**: NextAuth.js with Google OAuth
- **File Upload**: React Dropzone

### Backend (Python)
- **Framework**: FastAPI for high-performance async APIs
- **Language**: Python 3.11+
- **Database ORM**: SQLAlchemy 2.0 with Alembic migrations
- **Authentication**: JWT tokens with Authlib
- **AI Integration**: OpenRouter API client
- **Document Processing**:
  - PyPDF2 for PDF text extraction
  - python-docx for Word documents
  - openpyxl for Excel files
  - Pillow (PIL) for image processing
- **PDF Generation**: ReportLab for server-side PDF creation
- **File Storage**: Local filesystem with cloud storage option
- **Validation**: Pydantic for data validation
- **CORS**: Configured for frontend communication

### Database
- **Primary DB**: PostgreSQL 15+
  - JSONB fields for flexible fact storage
  - Full-text search capabilities
  - Robust ACID compliance
- **Alternative**: SQLite for development/local deployment

### AI Integration
- **API Gateway**: OpenRouter for unified access to multiple AI providers
- **Supported Providers**:
  - OpenAI (GPT-4, GPT-3.5-turbo)
  - Anthropic (Claude models)
  - Google (Gemini models)
- **AI Workflow**: LangChain for prompt chaining and AI orchestration
- **Vector Storage**: Optional ChromaDB for semantic search if needed

### Development & Deployment
- **Containerization**: Docker + Docker Compose
- **Frontend Deployment**: Vercel (optimal for Next.js)
- **Backend Deployment**: Railway, Render, or DigitalOcean App Platform
- **CI/CD**: GitHub Actions
- **Environment Management**: python-dotenv
- **API Documentation**: FastAPI automatic OpenAPI/Swagger docs

## Component Architecture

### Frontend Components Structure
```
src/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Authentication routes
│   ├── dashboard/         # Main application
│   ├── api/               # API routes
│   └── globals.css
├── components/            # Reusable UI components
│   ├── fps/              # FPS-specific components
│   │   ├── facts-stage.tsx
│   │   ├── problems-stage.tsx
│   │   └── solutions-stage.tsx
│   ├── chat/             # AI chat components
│   └── ui/               # Base UI components
├── lib/                  # Utilities and configurations
│   ├── ai/               # AI integration utilities
│   ├── db/               # Database utilities
│   └── validations/      # Form validations
└── types/                # TypeScript type definitions
```

### Backend Structure
```
app/
├── main.py              # FastAPI application entry point
├── core/                # Core configurations
│   ├── config.py        # Settings and environment
│   ├── security.py      # Authentication utilities
│   └── database.py      # Database connection
├── models/              # Database models
│   ├── user.py          # User model
│   ├── project.py       # FPS project model
│   └── document.py      # Document storage model
├── routers/             # API route handlers
│   ├── auth.py          # Authentication endpoints
│   ├── projects.py      # Project management
│   ├── fps.py           # FPS stage endpoints
│   ├── ai.py            # AI interaction endpoints
│   └── documents.py     # File upload/processing
├── services/            # Business logic
│   ├── ai_service.py    # AI integration service
│   ├── document_service.py # Document processing
│   └── pdf_service.py   # PDF generation
├── schemas/             # Pydantic schemas
└── utils/               # Utility functions
```

## Data Model Design

### Core Entities
```mermaid
erDiagram
    User ||--o{ Project : creates
    Project ||--o{ Document : contains
    Project ||--o{ Fact : contains
    Project ||--o{ Problem : contains
    Project ||--o{ Solution : contains
    Fact ||--o{ Problem : relates_to
    Problem ||--o{ Solution : leads_to

    User {
        string id PK
        string email
        string name
        string google_id
        datetime created_at
    }

    Project {
        string id PK
        string title
        text description
        string user_id FK
        json current_stage
        datetime created_at
        datetime updated_at
    }

    Document {
        string id PK
        string filename
        string file_type
        string file_path
        string project_id FK
        json extracted_data
        datetime uploaded_at
    }

    Fact {
        string id PK
        string project_id FK
        string category
        text content
        string source
        boolean verified
        json metadata
    }

    Problem {
        string id PK
        string project_id FK
        string fact_id FK
        text problem_statement
        int priority_score
        json root_causes
        string status
    }

    Solution {
        string id PK
        string project_id FK
        string problem_id FK
        text solution_description
        json feasibility_score
        json action_plan
        string status
    }
```

## API Design

### Authentication Endpoints
- `POST /auth/google` - Initiate Google OAuth
- `POST /auth/callback` - Handle OAuth callback
- `POST /auth/refresh` - Refresh JWT token
- `POST /auth/logout` - Invalidate user session

### Project Management
- `GET /projects` - List user projects
- `POST /projects` - Create new project
- `GET /projects/{id}` - Get project details
- `PUT /projects/{id}` - Update project
- `DELETE /projects/{id}` - Delete project

### FPS Stage Endpoints
- `POST /fps/{project_id}/facts` - Add/update facts
- `GET /fps/{project_id}/facts` - Retrieve facts
- `POST /fps/{project_id}/analyze` - AI analysis of facts
- `POST /fps/{project_id}/problems` - Generate problems from facts
- `POST /fps/{project_id}/solutions` - Generate solutions
- `GET /fps/{project_id}/report` - Generate PDF report

### AI Integration Endpoints
- `POST /ai/chat` - General AI chat interaction
- `POST /ai/analyze-document` - Document analysis
- `POST /ai/generate-questions` - Generate guiding questions
- `POST /ai/ideate-solutions` - Solution ideation

### Document Processing
- `POST /documents/upload` - Upload and process documents
- `GET /documents/{id}` - Retrieve document
- `DELETE /documents/{id}` - Delete document

## Security Considerations

### Authentication & Authorization
- JWT-based authentication with refresh tokens
- Google OAuth 2.0 integration
- Role-based access control (RBAC) for future team features
- Secure password storage (if needed for additional auth methods)

### Data Protection
- Input validation and sanitization
- SQL injection prevention via ORM
- XSS protection with proper escaping
- File upload security (type validation, size limits)
- API rate limiting

### AI Security
- API key management for AI providers
- Input/output filtering for sensitive data
- Cost monitoring and budget controls
- Fallback mechanisms for AI service failures

## Deployment Strategy

### Development Environment
- Docker Compose for local development
- Hot reload for both frontend and backend
- Local PostgreSQL instance
- Environment-based configuration

### Production Deployment
- Frontend: Vercel for global CDN and edge functions
- Backend: Railway for managed PostgreSQL and easy scaling
- File Storage: AWS S3 or similar for document storage
- CI/CD: GitHub Actions for automated testing and deployment

### Monitoring & Observability
- Application performance monitoring (APM)
- Error tracking and logging
- Database performance monitoring
- AI API usage and cost tracking

## AI Integration Strategy

### Modular AI Agent System
The system incorporates a flexible AI agent architecture that allows users to create custom AI agents with specific capabilities, integrating seamlessly with the FPS workflow while providing expanded functionality.

#### Core AI Agent Architecture
- **Custom Agent Creation**: User-friendly interface for building specialized AI agents
- **Provider Integration**: Support for multiple AI providers (OpenAI, Anthropic, Google) via OpenRouter
- **Model Selection**: Dynamic model selection based on task requirements and capabilities
- **Tool Integration**: Extensible tool system for enhanced AI capabilities
- **System Prompt Management**: Rich editor for creating detailed system prompts

#### Built-in Agent Types
- **Facts Analysis Agent**: Specialized in document analysis and fact extraction
- **Problem Identification Agent**: Expert in root cause analysis and problem formulation
- **Solution Generator Agent**: Creative solution ideation and planning
- **Custom User Agents**: User-created agents for specific use cases

### AI Provider Management
- **OpenRouter Integration**: Unified API for multiple AI providers with fallback mechanisms
- **Provider Selection**: Automatic provider selection based on task requirements and availability
- **Cost Optimization**: Provider routing based on cost-effectiveness and performance
- **Multi-Model Support**: Access to latest models from all major providers

### AI Workflow by FPS Stage

**Stage 1 (Facts) AI Functions:**
- Document analysis and key entity extraction
- Fact categorization and structuring
- Constraint identification using industry-specific knowledge
- Data validation and conflict detection

**Stage 2 (Problems) AI Functions:**
- Symptom pattern recognition in fact databases
- "How Might We" statement generation
- Automated 5 Whys analysis with evidence-based reasoning
- Priority scoring using impact and urgency algorithms

**Stage 3 (Solutions) AI Functions:**
- Solution ideation using analogical reasoning from similar problems
- SWOT analysis for each proposed solution
- Action plan decomposition with SMART goal setting
- Risk assessment and mitigation strategy suggestions

### Tool Integration System
- **Web Search**: Real-time web search capabilities
- **Calculations**: Mathematical and statistical analysis
- **Data Processing**: Advanced data analysis and visualization
- **Knowledge Base**: Access to historical project data
- **Custom Tools**: User-defined tools for specific needs

### Prompt Engineering Strategy
- Structured prompt templates for each FPS stage
- Context injection with relevant facts and constraints
- Chain-of-thought prompting for complex analysis
- Few-shot examples for consistent output formatting
- Dynamic prompt generation based on selected tools and capabilities

## Knowledge Base System

### Historical Data Management
- Storage of completed FPS projects for future reference
- Anonymized project data for AI model improvement
- Industry-specific solution patterns and best practices
- User preference learning for personalized guidance

### AI Model Enhancement
- Retrieval-augmented generation (RAG) for relevant historical insights
- Fine-tuning data collection for custom model training
- Success metric tracking for solution effectiveness

## Development Workflow

### Phase 1: Foundation (Tasks 1-6)
1. Set up Next.js project with TypeScript and basic structure
2. Implement authentication system with Google OAuth
3. Create FastAPI backend with database integration
4. Build file upload and document processing system
5. Implement database schema and migrations

### Phase 2: Core Features (Tasks 7-12)
1. Integrate OpenRouter AI API with provider management
2. Build FPS Stage 1 (Facts) with AI-powered analysis
3. Build FPS Stage 2 (Problems) with automated root cause analysis
4. Build FPS Stage 3 (Solutions) with AI ideation
5. Implement AI chat guidance system with contextual prompts
6. Create PDF report generation with consulting-style formatting

### Phase 3: Enhancement & Deployment (Tasks 13-18)
1. Add navigation between stages with state persistence
2. Implement project management and knowledge base features
3. Add CSV export functionality alongside PDF reports
4. Polish UI/UX with comprehensive responsive design
5. Implement comprehensive testing strategy
6. Set up production deployment and monitoring

## Testing Strategy

### Testing Levels
- **Unit Tests**: Individual function and component testing
- **Integration Tests**: API endpoint and database interaction testing
- **E2E Tests**: Complete user workflow testing
- **AI Tests**: Prompt effectiveness and output quality validation

### Testing Tools
- **Frontend**: Jest, React Testing Library, Cypress
- **Backend**: pytest, FastAPI TestClient, pytest-asyncio
- **AI Integration**: Custom validation scripts for AI outputs
- **Performance**: Locust for load testing

### Quality Metrics
- Code coverage >90% for critical paths
- AI output accuracy validation
- Performance benchmarks for all major operations
- User experience testing for accessibility compliance

## Error Handling & Resilience

### Error Categories
- **User Errors**: Invalid input validation with helpful messages
- **System Errors**: Graceful degradation with fallback mechanisms
- **AI Service Errors**: Provider fallback and retry logic
- **File Processing Errors**: Partial success handling for document processing

### Monitoring & Alerting
- Structured logging with correlation IDs
- Performance monitoring with key metrics
- Error rate tracking and alerting
- AI service health monitoring

## Data Management & Privacy

### Data Retention
- User projects: Indefinite until deleted by user
- AI conversation history: 30 days for debugging
- File uploads: Permanent until project deletion
- Analytics data: 12 months for usage insights

### Privacy Considerations
- No storage of sensitive personal data in AI prompts
- GDPR compliance for user data handling
- Data encryption at rest and in transit
- User consent for data usage in AI improvement

## Export Functionality

### PDF Report Features
- Professional consulting report format
- Executive summary with key insights
- Detailed sections for each FPS stage
- Action plan with timelines and responsibilities
- Visual charts and diagrams where applicable

### Additional Export Formats
- **CSV Export**: Structured data for further analysis
- **JSON Export**: Complete project data for backups
- **Word Document**: Editable format for further customization

## Mobile & Accessibility

### Responsive Design
- Mobile-first approach with progressive enhancement
- Touch-friendly interface for tablet and mobile devices
- Adaptive layouts for different screen sizes
- Optimized performance for mobile networks

### Accessibility Compliance
- WCAG 2.1 AA compliance
- Keyboard navigation support
- Screen reader compatibility
- High contrast mode support
- Font size adjustment capabilities

## Success Metrics

### Performance Targets
- Page load time: <2 seconds
- API response time: <500ms for most endpoints
- File upload processing: <30 seconds for typical documents
- PDF generation: <10 seconds

### User Experience
- 99% uptime for production services
- Intuitive 3-stage workflow
- Responsive design for mobile and desktop
- Accessible interface (WCAG 2.1 AA compliance)

### AI Integration Quality
- Accurate document analysis and fact extraction
- Relevant problem identification and solution suggestions
- Professional-quality PDF report generation
- Fallback mechanisms for AI service issues