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
- **AI Integration**:
  - **Primary AI**: Google Gemini Pro and Pro Vision via LangChain
  - **Embeddings**: Google text-gecko-003 for vector generation
  - **Fallback**: OpenRouter API client for multi-provider support
- **Document Processing**:
  - PyPDF2 for PDF text extraction
  - python-docx for Word documents
  - openpyxl for Excel files
  - Pillow (PIL) for image processing
  - **Google Cloud Vision AI** for OCR on images and scanned documents
- **Vector Database**:
  - pgvector extension for PostgreSQL vector storage
  - ChromaDB as alternative for development
- **PDF Generation**: ReportLab for server-side PDF creation
- **File Storage**: Local filesystem with cloud storage option
- **Validation**: Pydantic for data validation
- **CORS**: Configured for frontend communication

### Database
- **Primary DB**: PostgreSQL 15+
   - JSONB fields for flexible fact storage
   - Full-text search capabilities
   - Robust ACID compliance
   - Vector extension (pgvector) for embedding storage and similarity search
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

### Enhanced Database Schema for Document Processing & AI

```mermaid
erDiagram
    User ||--o{ Project : creates
    Project ||--o{ Document : contains
    Project ||--o{ Fact : contains
    Project ||--o{ DocumentChunk : contains
    Project ||--o{ Problem : contains
    Project ||--o{ Solution : contains
    Fact ||--o{ Problem : relates_to
    Problem ||--o{ Solution : leads_to
    Document ||--o{ DocumentChunk : divided_into
    DocumentChunk ||--o{ Fact : extracted_from

    User {
        string id PK
        string email
        string name
        string google_id
        datetime created_at
        datetime updated_at
    }

    Project {
        string id PK
        string title
        text description
        string user_id FK
        json current_stage
        string status
        datetime created_at
        datetime updated_at
    }

    Document {
        string id PK
        string filename
        string file_type
        string file_path
        string project_id FK
        string mime_type
        int file_size
        json processing_metadata
        string processing_status
        json extraction_results
        vector embedding
        datetime uploaded_at
        datetime processed_at
        string error_message
    }

    DocumentChunk {
        string id PK
        string document_id FK
        text content
        int chunk_index
        int start_char
        int end_char
        json metadata
        vector embedding
        float similarity_score
        datetime created_at
    }

    Fact {
        string id PK
        string project_id FK
        string category
        text content
        string source_type
        string source_id
        float confidence_score
        boolean verified
        json metadata
        string extraction_method
        datetime created_at
        datetime updated_at
    }

    Problem {
        string id PK
        string project_id FK
        string fact_id FK
        text problem_statement
        int priority_score
        json root_causes
        string status
        datetime created_at
        datetime updated_at
    }

    Solution {
        string id PK
        string project_id FK
        string problem_id FK
        text solution_description
        json feasibility_score
        json impact_score
        json effort_score
        json action_plan
        string status
        datetime created_at
        datetime updated_at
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

## Google Gemini AI Integration for Document Processing

### Document Processing Pipeline

```mermaid
graph TD
    A[Document Upload] --> B[File Validation & Storage]
    B --> C[Text Extraction]
    C --> D[Content Chunking]
    D --> E[Gemini AI Processing]
    E --> F[Fact Extraction]
    F --> G[Embedding Generation]
    G --> H[Vector Storage]
    H --> I[Fact Storage]
    I --> J[Search Index Update]

    style E fill:#4285F4,color:#fff
    style G fill:#34A853,color:#fff
```

### AI Processing Components

#### 1. Document Text Extraction
- **PDF Processing**: PyPDF2 for text and metadata extraction
- **Office Documents**: python-docx for Word, openpyxl for Excel
- **Image OCR**: Google Cloud Vision AI for image text extraction
- **Content Cleaning**: Remove headers, footers, and formatting artifacts

#### 2. Google Gemini AI Integration
- **Primary Model**: Gemini Pro for document understanding
- **Vision Model**: Gemini Pro Vision for image-rich documents
- **Embedding Model**: Gemini Embedding for vector generation
- **API Client**: LangChain Google Generative AI integration

#### 3. Fact Extraction Process
```typescript
interface FactExtractionRequest {
  documentId: string
  content: string
  documentType: 'pdf' | 'docx' | 'xlsx' | 'image'
  projectContext?: string
}

interface ExtractedFact {
  content: string
  category: 'financial' | 'operational' | 'market' | 'personnel' | 'technical' | 'other'
  confidence: number
  source: string
  entities: string[]
  relationships: string[]
  metadata: Record<string, any>
}
```

#### 4. Vector Embedding System
- **Embedding Model**: Google's text-gecko-003 for semantic search
- **Chunk Strategy**: 512-token chunks with 50-token overlap
- **Vector Dimensions**: 768-dimensional embeddings
- **Similarity Search**: Cosine similarity with pgvector

### API Design for Document Processing

#### Document Upload Endpoint
```typescript
POST /api/documents/upload
Content-Type: multipart/form-data

// Request
{
  file: File,
  projectId: string,
  processingOptions?: {
    extractFacts?: boolean,
    generateEmbeddings?: boolean,
    ocrImages?: boolean
  }
}

// Response
{
  documentId: string,
  status: 'uploaded' | 'processing' | 'completed' | 'failed',
  processingProgress: number,
  extractedFacts?: ExtractedFact[],
  error?: string
}
```

#### Real-time Processing Status
```typescript
GET /api/documents/{documentId}/status

// Response
{
  documentId: string,
  status: string,
  progress: number,
  currentStep: 'validating' | 'extracting' | 'chunking' | 'ai_processing' | 'embedding' | 'indexing',
  estimatedTimeRemaining: number,
  results?: {
    factsExtracted: number,
    chunksCreated: number,
    embeddingsGenerated: number
  }
}
```

#### Fact Search with Embeddings
```typescript
POST /api/facts/search

// Request
{
  query: string,
  projectId: string,
  filters?: {
    categories?: string[],
    confidence?: number,
    sources?: string[]
  },
  limit?: number,
  threshold?: number
}

// Response
{
  facts: Array<{
    fact: Fact,
    similarity: number,
    matchedChunks: DocumentChunk[]
  }>,
  totalResults: number,
  searchTime: number
}
```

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

## Enhanced Development Workflow with Google Gemini Integration

### Phase 1: Foundation & Document Processing (Tasks 1-8)
1. **Database Enhancement**: Set up pgvector extension and enhanced schema
2. **Google Gemini Integration**: Configure Google AI API keys and LangChain integration
3. **Document Processing Service**: Build comprehensive document upload and text extraction
4. **Vector Embedding System**: Implement Google text-gecko-003 embeddings with pgvector storage
5. **Enhanced Facts Stage**: Update frontend for real-time document processing
6. **AI-Powered Fact Extraction**: Integrate Gemini Pro for intelligent fact extraction
7. **Semantic Search**: Implement vector-based document and fact search
8. **Real-time Processing UI**: Add progress tracking and live updates

### Phase 2: Advanced AI Features (Tasks 9-16)
1. **Document Classification**: Use Gemini Vision for image-rich document analysis
2. **Context-Aware Fact Linking**: Connect related facts across documents using embeddings
3. **Automated Categorization**: AI-powered fact categorization with confidence scoring
4. **Cross-Document Analysis**: Identify relationships and patterns across multiple documents
5. **Intelligent Constraint Detection**: Auto-extract constraints and limitations from documents
6. **Fact Verification**: Cross-reference facts with external knowledge using Gemini
7. **Embedding Optimization**: Fine-tune chunking strategy for better semantic search
8. **Performance Monitoring**: Track AI processing speed and accuracy metrics

### Phase 3: Production Readiness (Tasks 17-24)
1. **Scalability Optimization**: Implement async processing and caching strategies
2. **Error Handling & Recovery**: Comprehensive fallback mechanisms for AI service failures
3. **Cost Optimization**: Implement AI provider routing and usage monitoring
4. **Advanced Search Features**: Multi-modal search combining text and semantic similarity
5. **Batch Processing**: Handle large document volumes efficiently
6. **Analytics Dashboard**: Track document processing metrics and AI performance
7. **Export Enhancements**: Add intelligent summarization for PDF reports
8. **Production Deployment**: Set up monitoring, logging, and performance optimization

### Implementation Timeline

#### Week 1-2: Foundation Setup
- [ ] Set up Google Cloud Vision AI and Gemini API credentials
- [ ] Install and configure pgvector PostgreSQL extension
- [ ] Update database schema with new document and embedding tables
- [ ] Create document processing service with text extraction
- [ ] Implement basic vector embedding generation

#### Week 3-4: Core AI Integration
- [ ] Integrate Google Gemini Pro for document analysis
- [ ] Build fact extraction pipeline with confidence scoring
- [ ] Implement semantic search with vector similarity
- [ ] Update frontend for real-time processing feedback
- [ ] Add document chunking and embedding storage

#### Week 5-6: Advanced Features
- [ ] Implement cross-document relationship detection
- [ ] Add automated fact categorization and linking
- [ ] Build constraint identification system
- [ ] Enhance search with multi-modal capabilities
- [ ] Add batch processing for multiple documents

#### Week 7-8: Optimization & Testing
- [ ] Implement comprehensive error handling and fallbacks
- [ ] Add performance monitoring and optimization
- [ ] Create analytics dashboard for processing metrics
- [ ] Conduct thorough testing of all AI integrations
- [ ] Optimize costs and implement usage monitoring

### Success Metrics for Document Processing

#### Performance Targets
- **Document Processing Speed**: <30 seconds for typical documents (<10MB)
- **Fact Extraction Accuracy**: >85% precision and recall
- **Embedding Generation**: <2 seconds per document chunk
- **Semantic Search**: <200ms response time for similarity queries
- **OCR Accuracy**: >95% for clear text images

#### Quality Metrics
- **AI-Generated Facts**: >80% user acceptance rate
- **Cross-Document Linking**: >70% accuracy in relationship detection
- **Category Classification**: >90% accuracy for fact categorization
- **Search Relevance**: >85% NDCG@10 for semantic search results

#### Scalability Targets
- **Concurrent Processing**: Support 10+ simultaneous document uploads
- **Storage Efficiency**: Optimal chunk sizes for 1M+ document chunks
- **Search Performance**: Sub-second response for 100k+ fact database
- **Cost Efficiency**: < $0.01 per document processed (typical case)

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