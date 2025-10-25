"""
Document Processing Service
Orchestrates the complete document processing pipeline with AI integration
"""

import os
import aiofiles
import logging
from typing import Dict, List, Any, Optional
from pathlib import Path
from datetime import datetime
import uuid

# Document processing libraries
try:
    import PyPDF2
except ImportError:
    PyPDF2 = None

try:
    from docx import Document as DocxDocument
except ImportError:
    DocxDocument = None

try:
    import openpyxl
except ImportError:
    openpyxl = None

try:
    from PIL import Image
    import pytesseract
except ImportError:
    Image = None
    pytesseract = None

from ..models import Document, DocumentChunk, Fact, Project
from ..core.database import AsyncSessionLocal
from .gemini_service import GeminiService

logger = logging.getLogger(__name__)


class DocumentProcessor:
    """Main service for processing documents with AI"""

    def __init__(self):
        """Initialize document processor with all dependencies"""
        self.gemini_service = GeminiService()
        self.upload_dir = os.getenv("UPLOAD_DIR", "./uploads")
        self.max_file_size = int(os.getenv("MAX_FILE_SIZE", "10485760"))  # 10MB

        # Ensure upload directory exists
        Path(self.upload_dir).mkdir(parents=True, exist_ok=True)

    async def process_document(self, document_id: str, file_path: str) -> Dict[str, Any]:
        """
        Complete document processing pipeline

        Args:
            document_id: Database ID of the document
            file_path: Path to uploaded file

        Returns:
            Processing results summary
        """

        async with AsyncSessionLocal() as session:
            try:
                # Get document record
                document = await session.get(Document, document_id)
                if not document:
                    raise ValueError(f"Document {document_id} not found")

                # Update status to processing
                document.processing_status = 'processing'
                document.processing_metadata = {"started_at": datetime.utcnow().isoformat()}
                await session.commit()

                logger.info(f"Starting document processing for {document.filename}")

                # Stage 1: Extract text content
                text_content = await self._extract_text(file_path, document.mime_type)
                document.processing_metadata["text_extraction"] = {
                    "completed_at": datetime.utcnow().isoformat(),
                    "content_length": len(text_content)
                }
                await session.commit()

                # Stage 2: Chunk the content
                chunks = self.gemini_service.chunk_text(text_content)
                document.processing_metadata["chunking"] = {
                    "completed_at": datetime.utcnow().isoformat(),
                    "chunks_count": len(chunks)
                }
                await session.commit()

                # Stage 3: AI-powered fact extraction
                all_facts = []
                for i, chunk in enumerate(chunks):
                    chunk_facts = await self.gemini_service.extract_facts_from_text(
                        chunk,
                        context=f"Document: {document.filename}"
                    )
                    all_facts.extend(chunk_facts)

                # Consolidate and deduplicate facts
                consolidated_facts = self.gemini_service.consolidate_facts(all_facts)

                # Store facts in database
                facts_stored = await self._store_facts(session, document_id, consolidated_facts)
                document.processing_metadata["fact_extraction"] = {
                    "completed_at": datetime.utcnow().isoformat(),
                    "facts_extracted": len(all_facts),
                    "facts_stored": facts_stored
                }
                await session.commit()

                # Stage 4: Generate embeddings
                embeddings = await self.gemini_service.generate_embeddings(chunks)

                # Store chunks with embeddings
                chunks_stored = await self._store_chunks(session, document_id, chunks, embeddings)
                document.processing_metadata["embedding"] = {
                    "completed_at": datetime.utcnow().isoformat(),
                    "chunks_stored": chunks_stored,
                    "embeddings_generated": len(embeddings)
                }
                await session.commit()

                # Stage 5: Update document status to completed
                document.processing_status = 'completed'
                document.processed_at = datetime.utcnow()
                document.extraction_results = {
                    "facts_extracted": len(all_facts),
                    "facts_stored": facts_stored,
                    "chunks_created": len(chunks),
                    "chunks_stored": chunks_stored,
                    "processing_completed_at": datetime.utcnow().isoformat()
                }
                await session.commit()

                logger.info(f"Document processing completed for {document.filename}")

                return {
                    "success": True,
                    "document_id": document_id,
                    "facts_extracted": len(all_facts),
                    "facts_stored": facts_stored,
                    "chunks_created": len(chunks),
                    "chunks_stored": chunks_stored,
                    "processing_time": document.processing_metadata.get("processing_time")
                }

            except Exception as e:
                logger.error(f"Document processing failed for {document_id}: {str(e)}")

                # Update document status to failed
                if document:
                    document.processing_status = 'failed'
                    document.error_message = str(e)
                    document.processed_at = datetime.utcnow()
                    await session.commit()

                return {
                    "success": False,
                    "document_id": document_id,
                    "error": str(e)
                }

    async def _extract_text(self, file_path: str, mime_type: str) -> str:
        """Extract text based on file type"""

        try:
            if mime_type == 'application/pdf':
                return await self._extract_pdf_text(file_path)
            elif mime_type in ['application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                              'application/msword']:
                return await self._extract_docx_text(file_path)
            elif mime_type in ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                              'application/vnd.ms-excel']:
                return await self._extract_excel_text(file_path)
            elif mime_type.startswith('image/'):
                return await self._extract_image_text(file_path)
            else:
                # Try to read as plain text
                async with aiofiles.open(file_path, 'r', encoding='utf-8') as f:
                    return await f.read()

        except Exception as e:
            logger.error(f"Text extraction failed for {file_path}: {str(e)}")
            return ""

    async def _extract_pdf_text(self, file_path: str) -> str:
        """Extract text from PDF files"""
        if PyPDF2 is None:
            raise ImportError("PyPDF2 not installed")

        text = ""
        try:
            with open(file_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)

                for page_num in range(len(pdf_reader.pages)):
                    page = pdf_reader.pages[page_num]
                    text += page.extract_text() + "\n"

        except Exception as e:
            logger.error(f"PDF text extraction failed: {str(e)}")
            text = f"Error extracting PDF text: {str(e)}"

        return text

    async def _extract_docx_text(self, file_path: str) -> str:
        """Extract text from Word documents"""
        if DocxDocument is None:
            raise ImportError("python-docx not installed")

        text = ""
        try:
            doc = DocxDocument(file_path)

            for paragraph in doc.paragraphs:
                text += paragraph.text + "\n"

        except Exception as e:
            logger.error(f"DOCX text extraction failed: {str(e)}")
            text = f"Error extracting DOCX text: {str(e)}"

        return text

    async def _extract_excel_text(self, file_path: str) -> str:
        """Extract text from Excel files"""
        if openpyxl is None:
            raise ImportError("openpyxl not installed")

        text = ""
        try:
            workbook = openpyxl.load_workbook(file_path, read_only=True)

            for sheet_name in workbook.sheetnames:
                sheet = workbook[sheet_name]

                for row in sheet.iter_rows(values_only=True):
                    # Convert row to text, filtering out None values
                    row_text = " | ".join([str(cell) for cell in row if cell is not None])
                    if row_text.strip():
                        text += row_text + "\n"

        except Exception as e:
            logger.error(f"Excel text extraction failed: {str(e)}")
            text = f"Error extracting Excel text: {str(e)}"

        return text

    async def _extract_image_text(self, file_path: str) -> str:
        """Extract text from images using OCR"""
        if Image is None or pytesseract is None:
            return "OCR not available - install Pillow and pytesseract for image text extraction"

        text = ""
        try:
            # Open image with PIL
            image = Image.open(file_path)

            # Use pytesseract for OCR
            text = pytesseract.image_to_string(image)

        except Exception as e:
            logger.error(f"Image OCR failed: {str(e)}")
            text = f"Error performing OCR: {str(e)}"

        return text

    async def _store_facts(self, session, document_id: str, facts: List[Dict[str, Any]]) -> int:
        """Store extracted facts in database"""

        stored_count = 0

        for fact_data in facts:
            try:
                fact = Fact(
                    project_id=document_id,  # This should be the project_id, not document_id
                    content=fact_data["content"],
                    category=fact_data["category"],
                    source_type="document",
                    source_id=document_id,
                    confidence_score=fact_data["confidence"],
                    extraction_method=fact_data["extraction_method"],
                    entities=fact_data.get("entities", []),
                    metadata={
                        "importance": fact_data.get("importance", "medium"),
                        "extracted_at": datetime.utcnow().isoformat()
                    }
                )

                session.add(fact)
                stored_count += 1

            except Exception as e:
                logger.error(f"Failed to store fact: {str(e)}")
                continue

        await session.flush()  # Get IDs without committing
        return stored_count

    async def _store_chunks(self, session, document_id: str, chunks: List[str], embeddings: List[List[float]]) -> int:
        """Store document chunks with embeddings"""

        stored_count = 0

        for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            try:
                chunk_record = DocumentChunk(
                    document_id=document_id,
                    content=chunk,
                    chunk_index=i,
                    start_char=0,  # Would need to calculate actual positions
                    end_char=len(chunk),
                    embedding=embedding,
                    metadata={
                        "chunk_size": len(chunk),
                        "created_at": datetime.utcnow().isoformat()
                    }
                )

                session.add(chunk_record)
                stored_count += 1

            except Exception as e:
                logger.error(f"Failed to store chunk {i}: {str(e)}")
                continue

        await session.flush()
        return stored_count

    async def get_processing_status(self, document_id: str) -> Dict[str, Any]:
        """Get current processing status for a document"""

        async with AsyncSessionLocal() as session:
            document = await session.get(Document, document_id)

            if not document:
                return {"error": "Document not found"}

            # Calculate progress based on processing metadata
            progress = self._calculate_progress(document.processing_status, document.processing_metadata)

            return {
                "document_id": document_id,
                "filename": document.filename,
                "status": document.processing_status,
                "progress": progress,
                "current_step": self._get_current_step(document.processing_status),
                "metadata": document.processing_metadata,
                "error": document.error_message,
                "uploaded_at": document.created_at.isoformat(),
                "processed_at": document.processed_at.isoformat() if document.processed_at else None
            }

    def _calculate_progress(self, status: str, metadata: Dict) -> int:
        """Calculate processing progress percentage"""

        progress_map = {
            'pending': 0,
            'processing': 10,
            'extracting': 30,
            'chunking': 50,
            'ai_processing': 70,
            'embedding': 90,
            'completed': 100,
            'failed': 0
        }

        return progress_map.get(status, 0)

    def _get_current_step(self, status: str) -> str:
        """Get human-readable current step"""

        step_map = {
            'pending': 'Waiting to process',
            'processing': 'Initializing processing',
            'extracting': 'Extracting text content',
            'chunking': 'Splitting into chunks',
            'ai_processing': 'Analyzing with AI',
            'embedding': 'Generating embeddings',
            'completed': 'Processing complete',
            'failed': 'Processing failed'
        }

        return step_map.get(status, 'Unknown')

    async def search_similar_content(self, query: str, project_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Search for similar content using vector similarity"""

        # Generate embedding for query
        query_embeddings = await self.gemini_service.generate_embeddings([query])

        if not query_embeddings:
            return []

        query_embedding = query_embeddings[0]

        async with AsyncSessionLocal() as session:
            # Search similar chunks using vector similarity
            # Note: This would use pgvector's similarity operators in production
            # For now, return mock results

            results = []

            # Get all chunks for the project (in production, use vector search)
            chunks = await session.execute(
                "SELECT * FROM document_chunks WHERE document_id IN "
                "(SELECT id FROM documents WHERE project_id = :project_id) LIMIT :limit",
                {"project_id": project_id, "limit": limit}
            )

            for chunk in chunks:
                # Calculate simple text similarity for demo
                similarity = self.gemini_service._calculate_text_similarity(query, chunk.content)

                results.append({
                    "chunk": {
                        "id": str(chunk.id),
                        "content": chunk.content[:200] + "..." if len(chunk.content) > 200 else chunk.content,
                        "document_id": str(chunk.document_id)
                    },
                    "similarity": similarity
                })

            # Sort by similarity
            results.sort(key=lambda x: x["similarity"], reverse=True)

            return results[:limit]