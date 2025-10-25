# Google Gemini AI Document Processing Implementation Plan

## Overview

This document outlines the comprehensive plan for implementing real document processing using Google Gemini AI models, replacing the current mock processing system with actual AI-powered document analysis, fact extraction, and vector embeddings.

## Current State Analysis

### Existing Infrastructure ✅
- **Google AI API Key**: Already configured in `settings.GOOGLE_AI_API_KEY`
- **LangChain Integration**: `langchain-google-genai==0.0.6` already in requirements
- **Database Foundation**: PostgreSQL with async support ready
- **File Upload System**: Basic upload functionality exists in frontend
- **Document Processing Libraries**: PyPDF2, python-docx, openpyxl already available

### Missing Components ❌
- **Vector Database**: No pgvector extension or embedding storage
- **AI Document Processing**: No real AI integration for document analysis
- **Fact Extraction Pipeline**: No automated fact extraction from documents
- **Semantic Search**: No vector-based document search capabilities
- **Real-time Processing**: No progress tracking or live updates

## Technical Architecture

### 1. Database Schema Enhancement

#### New Tables Required

```sql
-- Enable vector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Enhanced Document table
ALTER TABLE documents ADD COLUMN IF NOT EXISTS
    mime_type VARCHAR(100),
    file_size INTEGER,
    processing_status VARCHAR(20) DEFAULT 'pending',
    processing_metadata JSONB,
    extraction_results JSONB,
    embedding VECTOR(768), -- Google text-gecko-003 dimensions
    error_message TEXT,
    processed_at TIMESTAMP;

-- Document Chunks table for semantic search
CREATE TABLE document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    chunk_index INTEGER NOT NULL,
    start_char INTEGER NOT NULL,
    end_char INTEGER NOT NULL,
    metadata JSONB DEFAULT '{}',
    embedding VECTOR(768),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enhanced Facts table
ALTER TABLE facts ADD COLUMN IF NOT EXISTS
    source_type VARCHAR(20) DEFAULT 'manual', -- 'manual', 'document', 'ai'
    source_id UUID, -- References document_id or chunk_id
    confidence_score FLOAT DEFAULT 0.0,
    extraction_method VARCHAR(50), -- 'gemini_pro', 'gemini_vision', 'ocr'
    entities TEXT[], -- Extracted entities
    relationships JSONB, -- Entity relationships
    verification_status VARCHAR(20) DEFAULT 'unverified';

-- Create indexes for performance
CREATE INDEX idx_documents_project_status ON documents(project_id, processing_status);
CREATE INDEX idx_facts_project_category ON facts(project_id, category);
CREATE INDEX idx_chunks_document_id ON document_chunks(document_id);
CREATE INDEX idx_embeddings_similarity ON document_chunks USING ivfflat (embedding vector_cosine_ops);
```

### 2. Google Gemini AI Integration

#### API Configuration

```python
# backend/app/services/gemini_service.py
from langchain_google_genai import GoogleGenerativeAI, GoogleGenerativeAIEmbeddings
import os
from typing import List, Dict, Any
import logging

class GeminiService:
    def __init__(self):
        self.api_key = os.getenv("GOOGLE_AI_API_KEY")
        self.text_model = GoogleGenerativeAI(
            model="gemini-pro",
            temperature=0.1,
            max_tokens=2048
        )
        self.vision_model = GoogleGenerativeAI(
            model="gemini-pro-vision",
            temperature=0.1,
            max_tokens=2048
        )
        self.embedding_model = GoogleGenerativeAIEmbeddings(
            model="models/text-embedding-004"  # Latest embedding model
        )

    async def extract_facts_from_text(self, text: str, context: str = None) -> List[Dict]:
        """Extract structured facts from document text using Gemini Pro"""

        prompt = f"""
        Analyze the following text and extract key facts in JSON format:

        TEXT: {text}

        CONTEXT: {context or "General business document"}

        Return ONLY a JSON array of facts with this structure:
        [
            {{
                "content": "The fact statement",
                "category": "financial|operational|market|personnel|technical|other",
                "confidence": 0.0-1.0,
                "entities": ["entity1", "entity2"],
                "importance": "high|medium|low"
            }}
        ]
        """

        try:
            response = await self.text_model.ainvoke(prompt)
            # Parse and validate JSON response
            facts = self._parse_fact_response(response)
            return facts
        except Exception as e:
            logging.error(f"Gemini fact extraction failed: {e}")
            return []

    async def process_image_document(self, image_path: str, text_content: str = None) -> List[Dict]:
        """Process image-rich documents using Gemini Vision"""

        # Implementation for OCR and image analysis
        pass

    async def generate_embeddings(self, texts: List[str]) -> List[List[float]]:
        """Generate vector embeddings for semantic search"""

        try:
            embeddings = await self.embedding_model.aembed_documents(texts)
            return embeddings
        except Exception as e:
            logging.error(f"Embedding generation failed: {e}")
            return []
```

### 3. Document Processing Pipeline

#### Processing Stages

```python
# backend/app/services/document_processor.py
class DocumentProcessor:
    def __init__(self):
        self.gemini_service = GeminiService()
        self.text_extractors = {
            'pdf': PDFTextExtractor(),
            'docx': DocxTextExtractor(),
            'xlsx': ExcelTextExtractor(),
            'image': ImageTextExtractor()
        }

    async def process_document(self, document_id: str, file_path: str) -> Dict:
        """Complete document processing pipeline"""

        # Stage 1: Update status to processing
        await self._update_document_status(document_id, 'processing', 10)

        # Stage 2: Extract text content
        text_content = await self._extract_text(file_path)
        await self._update_document_status(document_id, 'extracting', 30)

        # Stage 3: Chunk the content
        chunks = await self._chunk_content(text_content)
        await self._update_document_status(document_id, 'chunking', 50)

        # Stage 4: AI-powered fact extraction
        facts = await self._extract_facts(chunks, document_id)
        await self._update_document_status(document_id, 'ai_processing', 70)

        # Stage 5: Generate embeddings
        embeddings = await self._generate_embeddings(chunks)
        await self._update_document_status(document_id, 'embedding', 90)

        # Stage 6: Store chunks and embeddings
        await self._store_chunks_and_embeddings(document_id, chunks, embeddings)
        await self._update_document_status(document_id, 'completed', 100)

        return {
            'facts_extracted': len(facts),
            'chunks_created': len(chunks),
            'embeddings_generated': len(embeddings)
        }

    async def _extract_text(self, file_path: str) -> str:
        """Extract text based on file type"""
        file_ext = Path(file_path).suffix.lower()

        if file_ext == '.pdf':
            return await self.text_extractors['pdf'].extract(file_path)
        elif file_ext in ['.docx', '.doc']:
            return await self.text_extractors['docx'].extract(file_path)
        elif file_ext in ['.xlsx', '.xls']:
            return await self.text_extractors['xlsx'].extract(file_path)
        elif file_ext in ['.jpg', '.jpeg', '.png', '.gif']:
            return await self.text_extractors['image'].extract(file_path)
        else:
            raise ValueError(f"Unsupported file type: {file_ext}")

    async def _chunk_content(self, content: str, chunk_size: int = 512) -> List[str]:
        """Split content into manageable chunks for AI processing"""
        # Implementation with overlap for context preservation
        pass

    async def _extract_facts(self, chunks: List[str], document_id: str) -> List[Dict]:
        """Extract facts from all chunks using Gemini AI"""
        all_facts = []

        for chunk in chunks:
            chunk_facts = await self.gemini_service.extract_facts_from_text(chunk)
            all_facts.extend(chunk_facts)

        # Remove duplicates and consolidate similar facts
        consolidated_facts = self._consolidate_facts(all_facts)

        # Store facts in database
        await self._store_facts(document_id, consolidated_facts)

        return consolidated_facts
```

### 4. API Endpoints

#### Enhanced Document Router

```python
# backend/app/routers/documents.py
from fastapi import APIRouter, UploadFile, File, BackgroundTasks, HTTPException
from typing import List, Dict, Any
import aiofiles
import os
from pathlib import Path

router = APIRouter()
document_processor = DocumentProcessor()

@router.post("/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    project_id: str = Form(...)
):
    """Upload and process a document with AI"""

    # Validate file
    if not await validate_file(file):
        raise HTTPException(400, "Invalid file type or size")

    # Save file temporarily
    temp_path = await save_upload_file(file)

    # Create document record
    document = await create_document_record(file, project_id, temp_path)

    # Start background processing
    background_tasks.add_task(
        document_processor.process_document,
        document.id,
        temp_path
    )

    return {
        "document_id": document.id,
        "status": "processing",
        "message": "Document uploaded and processing started"
    }

@router.get("/{document_id}/status")
async def get_processing_status(document_id: str):
    """Get real-time processing status"""
    document = await get_document(document_id)

    return {
        "document_id": document_id,
        "status": document.processing_status,
        "progress": calculate_progress(document.processing_status),
        "current_step": get_current_step(document.processing_status),
        "estimated_time": estimate_remaining_time(document),
        "results": document.extraction_results
    }

@router.post("/search")
async def semantic_search(
    query: str = Body(...),
    project_id: str = Body(...),
    limit: int = 10
):
    """Search documents and facts using semantic similarity"""
    # Generate embedding for query
    query_embedding = await gemini_service.generate_embeddings([query])

    # Search similar chunks and facts
    results = await search_similar_content(query_embedding[0], project_id, limit)

    return {
        "query": query,
        "results": results,
        "total": len(results)
    }
```

### 5. Frontend Integration

#### Real-time Processing Updates

```typescript
// frontend/src/components/fps/enhanced-facts-stage.tsx
interface ProcessingStatus {
  documentId: string
  status: 'uploading' | 'processing' | 'completed' | 'failed'
  progress: number
  currentStep: string
  estimatedTimeRemaining: number
  results?: {
    factsExtracted: number
    chunksCreated: number
  }
}

export function EnhancedFactsStage({ projectId, onComplete }: FactsStageProps) {
  const [documents, setDocuments] = useState<DocumentUpload[]>([])
  const [processingStatuses, setProcessingStatuses] = useState<Map<string, ProcessingStatus>>(new Map())

  // Poll for processing status
  useEffect(() => {
    const interval = setInterval(async () => {
      for (const doc of documents.filter(d => d.status === 'processing')) {
        const status = await fetchDocumentStatus(doc.id)
        setProcessingStatuses(prev => new Map(prev.set(doc.id, status)))

        if (status.status === 'completed') {
          // Update document with extracted facts
          await loadExtractedFacts(doc.id)
        }
      }
    }, 2000)

    return () => clearInterval(interval)
  }, [documents])

  const fetchDocumentStatus = async (documentId: string): Promise<ProcessingStatus> => {
    const response = await fetch(`/api/documents/${documentId}/status`)
    return response.json()
  }

  // Enhanced progress display
  const renderProcessingProgress = (document: DocumentUpload) => {
    const status = processingStatuses.get(document.id)
    if (!status || status.status === 'completed') return null

    return (
      <div className="mt-2">
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
          <span>{status.currentStep}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${status.progress}%` }}
          ></div>
        </div>
        {status.estimatedTimeRemaining && (
          <p className="text-xs text-gray-500 mt-1">
            ~{status.estimatedTimeRemaining}s remaining
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="enhanced-facts-stage">
      {/* Enhanced document upload section */}
      <DocumentUploadSection
        onDocumentUpload={handleDocumentUpload}
        processingStatuses={processingStatuses}
      />

      {/* Real-time processing feedback */}
      <ProcessingStatusDisplay statuses={processingStatuses} />

      {/* Enhanced facts display with AI confidence */}
      <FactsDisplay facts={facts} showConfidence={true} />
    </div>
  )
}
```

## Implementation Phases

### Phase 1: Foundation (Week 1)

#### Database Setup
- [ ] Install and configure pgvector extension
- [ ] Run database migrations for new schema
- [ ] Set up vector indexes for performance

#### Basic AI Integration
- [ ] Configure Google Gemini API credentials
- [ ] Test basic text generation with Gemini Pro
- [ ] Implement embedding generation with text-gecko-003

### Phase 2: Document Processing (Week 2)

#### Text Extraction Enhancement
- [ ] Improve PDF text extraction accuracy
- [ ] Add OCR support for images using Google Vision AI
- [ ] Implement content chunking with overlap

#### AI Fact Extraction
- [ ] Build fact extraction prompts for Gemini Pro
- [ ] Implement fact consolidation and deduplication
- [ ] Add confidence scoring and validation

### Phase 3: Vector Search (Week 3)

#### Embedding Storage
- [ ] Store document chunks with embeddings in pgvector
- [ ] Implement similarity search queries
- [ ] Add hybrid search (text + semantic)

#### Frontend Integration
- [ ] Add real-time processing status updates
- [ ] Implement semantic search interface
- [ ] Add confidence indicators for AI-extracted facts

### Phase 4: Optimization (Week 4)

#### Performance Tuning
- [ ] Optimize chunk sizes for better search accuracy
- [ ] Implement caching for frequent queries
- [ ] Add batch processing for multiple documents

#### Error Handling
- [ ] Implement comprehensive fallback mechanisms
- [ ] Add retry logic for AI service failures
- [ ] Create manual review process for low-confidence facts

## Configuration Requirements

### Environment Variables

```bash
# Google AI API
GOOGLE_AI_API_KEY=your_google_ai_api_key

# Enhanced processing settings
DOCUMENT_CHUNK_SIZE=512
DOCUMENT_CHUNK_OVERLAP=50
MAX_AI_PROCESSING_TIME=30
AI_CONFIDENCE_THRESHOLD=0.7

# Vector search settings
VECTOR_SIMILARITY_THRESHOLD=0.8
MAX_SEARCH_RESULTS=20

# Processing queue settings
MAX_CONCURRENT_PROCESSING=5
PROCESSING_QUEUE_SIZE=100
```

### API Rate Limits & Costs

#### Google Gemini Pricing (as of 2024)
- **Gemini Pro**: $0.00025 / 1K characters (input), $0.0005 / 1K characters (output)
- **Gemini Pro Vision**: $0.00025 / 1K characters (input), $0.0005 / 1K characters (output)
- **Text Embedding**: $0.000025 / 1K tokens

#### Estimated Costs per Document
- **Text Document (1000 tokens)**: ~$0.001 - $0.003
- **Document with Images**: ~$0.005 - $0.01
- **Embedding Generation**: ~$0.0001 per document

## Testing Strategy

### Unit Tests
- [ ] Test individual document processing functions
- [ ] Validate AI fact extraction accuracy
- [ ] Test vector similarity calculations

### Integration Tests
- [ ] End-to-end document upload and processing
- [ ] API endpoint testing with various file types
- [ ] Database operation validation

### Performance Tests
- [ ] Load testing for concurrent document processing
- [ ] Search performance with large document sets
- [ ] AI service response time monitoring

## Monitoring & Analytics

### Key Metrics to Track
- **Processing Success Rate**: Percentage of documents processed successfully
- **Average Processing Time**: Time from upload to completion
- **Fact Extraction Accuracy**: User validation of extracted facts
- **Search Relevance**: Click-through rates on search results
- **AI Service Costs**: Monthly API usage costs

### Dashboard Components
- [ ] Real-time processing queue status
- [ ] AI service health monitoring
- [ ] Cost tracking and budget alerts
- [ ] Performance metrics visualization

## Risk Mitigation

### Fallback Strategies
1. **AI Service Failure**: Fall back to basic text extraction without AI analysis
2. **Low Confidence Facts**: Flag for manual review instead of auto-adding
3. **Rate Limiting**: Queue documents for later processing
4. **Network Issues**: Retry failed operations with exponential backoff

### Data Quality Assurance
1. **Fact Validation**: Cross-reference extracted facts with document content
2. **Confidence Thresholds**: Only use high-confidence facts automatically
3. **Manual Review Process**: Allow users to validate and edit AI-extracted facts
4. **Audit Trail**: Track all AI processing decisions and modifications

## Success Criteria

### Technical Success
- [ ] Process 100+ documents without manual intervention
- [ ] Achieve >85% accuracy in fact extraction
- [ ] Maintain <30 second processing time for typical documents
- [ ] Support concurrent processing of 5+ documents

### User Experience Success
- [ ] Users can upload documents and see real-time processing
- [ ] Extracted facts are relevant and useful for problem-solving
- [ ] Search functionality helps users find information across documents
- [ ] Manual fact editing and validation process is intuitive

This implementation plan provides a comprehensive roadmap for integrating Google Gemini AI with real document processing capabilities, transforming the current mock system into a powerful AI-driven facts extraction and analysis platform.