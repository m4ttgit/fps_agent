"""
Document Processing Router
Handles document upload, processing, and search with Google Gemini AI
"""

import os
import aiofiles
import logging
from typing import Dict, List, Any, Optional
from pathlib import Path
from datetime import datetime
import uuid

from fastapi import APIRouter, UploadFile, File, Form, HTTPException, BackgroundTasks, Depends
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.database import get_db
from ..models import Document, Project
from ..services.document_processor import DocumentProcessor
from ..services.gemini_service import GeminiService

logger = logging.getLogger(__name__)

router = APIRouter()
document_processor = DocumentProcessor()
gemini_service = GeminiService()


@router.post("/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    project_id: str = Form(...),
    db: AsyncSession = Depends(get_db)
):
    """
    Upload and process a document with AI

    Args:
        file: Document file (PDF, Word, Excel, Images)
        project_id: Project to associate document with
        db: Database session

    Returns:
        Upload confirmation with processing status
    """

    try:
        # Validate file
        if not file.filename:
            raise HTTPException(status_code=400, detail="No file provided")

        # Check file size
        file_size = 0
        content = await file.read()
        file_size = len(content)

        if file_size > document_processor.max_file_size:
            raise HTTPException(
                status_code=413,
                detail=f"File too large. Maximum size: {document_processor.max_file_size} bytes"
            )

        # Reset file pointer
        await file.seek(0)

        # Validate file type
        allowed_types = [
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'image/jpeg',
            'image/png',
            'image/gif',
            'image/webp'
        ]

        if file.content_type not in allowed_types:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type: {file.content_type}"
            )

        # Verify project exists
        project = await db.get(Project, project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

        # Generate unique filename to prevent conflicts
        file_extension = Path(file.filename).suffix.lower()
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        file_path = os.path.join(document_processor.upload_dir, unique_filename)

        # Save file
        async with aiofiles.open(file_path, 'wb') as f:
            await f.write(content)

        # Create document record
        document = Document(
            filename=file.filename,
            file_type=file_extension,
            file_path=file_path,
            mime_type=file.content_type,
            file_size=file_size,
            project_id=project_id,
            processing_status='pending',
            processing_metadata={
                "uploaded_at": datetime.utcnow().isoformat(),
                "original_filename": file.filename
            }
        )

        db.add(document)
        await db.flush()  # Get the document ID

        # Start background processing
        background_tasks.add_task(
            document_processor.process_document,
            str(document.id),
            file_path
        )

        logger.info(f"Document uploaded: {file.filename} (ID: {document.id})")

        return {
            "document_id": str(document.id),
            "filename": file.filename,
            "status": "processing",
            "message": "Document uploaded and processing started",
            "estimated_time": "30-60 seconds"
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Document upload failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")


@router.get("/{document_id}/status")
async def get_processing_status(document_id: str):
    """
    Get real-time processing status for a document

    Args:
        document_id: Document ID to check

    Returns:
        Current processing status and progress
    """

    try:
        status = await document_processor.get_processing_status(document_id)

        if "error" in status:
            raise HTTPException(status_code=404, detail=status["error"])

        return status

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Status check failed for document {document_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Status check failed: {str(e)}")


@router.post("/search")
async def semantic_search(
    query: str = Form(...),
    project_id: str = Form(...),
    limit: int = Form(10, description="Maximum number of results"),
    threshold: float = Form(0.1, description="Minimum similarity threshold")
):
    """
    Search documents and facts using semantic similarity

    Args:
        query: Search query text
        project_id: Project to search within
        limit: Maximum results to return
        threshold: Minimum similarity score

    Returns:
        Similar content with relevance scores
    """

    try:
        if not query.strip():
            raise HTTPException(status_code=400, detail="Query cannot be empty")

        # Verify project exists (basic validation)
        # In production, you'd check database here

        # Perform semantic search
        results = await document_processor.search_similar_content(query, project_id, limit)

        # Filter by threshold
        filtered_results = [
            result for result in results
            if result["similarity"] >= threshold
        ]

        return {
            "query": query,
            "project_id": project_id,
            "results": filtered_results,
            "total_results": len(filtered_results),
            "threshold": threshold,
            "search_timestamp": datetime.utcnow().isoformat()
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Search failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")


@router.get("/{document_id}")
async def get_document(document_id: str, db: AsyncSession = Depends(get_db)):
    """
    Get document details and metadata

    Args:
        document_id: Document ID
        db: Database session

    Returns:
        Document information and processing results
    """

    try:
        document = await db.get(Document, document_id)

        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        # Get associated facts
        facts_query = "SELECT * FROM facts WHERE source_id = :document_id"
        facts_result = await db.execute(facts_query, {"document_id": document_id})
        facts = facts_result.fetchall()

        # Get document chunks
        chunks_query = "SELECT * FROM document_chunks WHERE document_id = :document_id ORDER BY chunk_index"
        chunks_result = await db.execute(chunks_query, {"document_id": document_id})
        chunks = chunks_result.fetchall()

        return {
            "id": str(document.id),
            "filename": document.filename,
            "file_type": document.file_type,
            "file_size": document.file_size,
            "mime_type": document.mime_type,
            "processing_status": document.processing_status,
            "uploaded_at": document.created_at.isoformat(),
            "processed_at": document.processed_at.isoformat() if document.processed_at else None,
            "error_message": document.error_message,
            "extraction_results": document.extraction_results,
            "facts_count": len(facts),
            "chunks_count": len(chunks),
            "project_id": str(document.project_id)
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Document retrieval failed for {document_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Document retrieval failed: {str(e)}")


@router.delete("/{document_id}")
async def delete_document(document_id: str, db: AsyncSession = Depends(get_db)):
    """
    Delete a document and all associated data

    Args:
        document_id: Document ID to delete
        db: Database session

    Returns:
        Deletion confirmation
    """

    try:
        document = await db.get(Document, document_id)

        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        # Delete file from filesystem
        if os.path.exists(document.file_path):
            os.remove(document.file_path)

        # Delete from database (cascades to chunks and facts)
        await db.delete(document)
        await db.commit()

        logger.info(f"Document deleted: {document.filename} (ID: {document_id})")

        return {
            "message": "Document deleted successfully",
            "document_id": document_id,
            "filename": document.filename
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Document deletion failed for {document_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Document deletion failed: {str(e)}")


@router.get("/test/gemini")
async def test_gemini_connection():
    """
    Test Google Gemini AI service connection

    Returns:
        Connection test results
    """

    try:
        result = await gemini_service.test_connection()

        return {
            "service": "Google Gemini AI",
            "test_timestamp": datetime.utcnow().isoformat(),
            "result": result
        }

    except Exception as e:
        logger.error(f"Gemini connection test failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Connection test failed: {str(e)}")


@router.post("/process/{document_id}")
async def trigger_document_processing(
    document_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """
    Manually trigger document processing (for failed documents)

    Args:
        document_id: Document ID to reprocess
        background_tasks: FastAPI background tasks
        db: Database session

    Returns:
        Processing trigger confirmation
    """

    try:
        document = await db.get(Document, document_id)

        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        if document.processing_status in ['processing', 'completed']:
            raise HTTPException(
                status_code=400,
                detail=f"Document is already {document.processing_status}"
            )

        # Reset document status
        document.processing_status = 'pending'
        document.error_message = None
        await db.commit()

        # Trigger reprocessing
        background_tasks.add_task(
            document_processor.process_document,
            str(document.id),
            document.file_path
        )

        return {
            "document_id": document_id,
            "filename": document.filename,
            "status": "reprocessing_triggered",
            "message": "Document processing restarted"
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Processing trigger failed for {document_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Processing trigger failed: {str(e)}")