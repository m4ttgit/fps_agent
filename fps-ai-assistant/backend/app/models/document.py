"""
Enhanced Document model for AI-powered processing
Supports vector embeddings and real-time processing status
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON, Float
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from .base import Base, TimestampMixin

# Try to import VECTOR type for pgvector, fallback to JSON if not available
try:
    from sqlalchemy.dialects.postgresql import VECTOR
    VECTOR_AVAILABLE = True
except ImportError:
    VECTOR_AVAILABLE = False
    # Create a mock VECTOR type for development
    class VECTOR:
        def __init__(self, dimensions):
            self.dimensions = dimensions


class Document(Base, TimestampMixin):
    """Enhanced document model with AI processing capabilities"""

    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    filename = Column(String(255), nullable=False)
    file_type = Column(String(100), nullable=False)
    file_path = Column(String(500), nullable=False)
    mime_type = Column(String(100))
    file_size = Column(Integer)

    # Processing status tracking
    processing_status = Column(String(20), default='pending')  # pending, processing, completed, failed
    processing_metadata = Column(JSON)  # Store processing details
    extraction_results = Column(JSON)   # Store AI extraction results

    # Vector embedding for semantic search
    if VECTOR_AVAILABLE:
        embedding = Column(VECTOR(768))  # Google text-embedding-004 dimensions
    else:
        embedding = Column(JSON)  # Fallback to JSON array for development

    # Error handling
    error_message = Column(Text)

    # Timestamps
    processed_at = Column(DateTime)

    # Foreign keys
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False)

    # Relationships
    project = relationship("Project", back_populates="documents")
    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")
    facts = relationship("Fact", back_populates="document", cascade="all, delete-orphan")


class DocumentChunk(Base, TimestampMixin):
    """Document chunks for semantic search and AI processing"""

    __tablename__ = "document_chunks"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    document_id = Column(String(36), ForeignKey("documents.id"), nullable=False)

    # Chunk content and positioning
    content = Column(Text, nullable=False)
    chunk_index = Column(Integer, nullable=False)
    start_char = Column(Integer, nullable=False)
    end_char = Column(Integer, nullable=False)

    # Metadata for processing
    metadata_ = Column(JSON, default=dict)

    # Vector embedding for semantic search
    if VECTOR_AVAILABLE:
        embedding = Column(VECTOR(768))  # Google text-embedding-004 dimensions
    else:
        embedding = Column(JSON)  # Fallback to JSON array for development

    # Similarity scoring for search results
    similarity_score = Column(Float)

    # Relationships
    document = relationship("Document", back_populates="chunks")


class Fact(Base, TimestampMixin):
    """Enhanced fact model with AI extraction metadata"""

    __tablename__ = "facts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False)

    # Fact content and categorization
    content = Column(Text, nullable=False)
    category = Column(String(50), nullable=False)  # financial, operational, market, personnel, technical, other

    # Source tracking
    source_type = Column(String(20), default='manual')  # manual, document, ai
    source_id = Column(String(36))  # References document_id or chunk_id

    # AI confidence and metadata
    confidence_score = Column(Float, default=0.0)
    extraction_method = Column(String(50))  # gemini_pro, gemini_vision, ocr, manual

    # Verification and validation
    verified = Column(String(20), default='unverified')  # unverified, verified, rejected
    verification_notes = Column(Text)

    # Enhanced metadata
    entities = Column(JSON)  # Extracted entities from AI
    relationships = Column(JSON)  # Entity relationships
    metadata_ = Column(JSON, default=dict)  # Additional metadata

    # Relationships
    project = relationship("Project", back_populates="facts")
    document = relationship("Document", back_populates="facts")


class Project(Base, TimestampMixin):
    """Enhanced project model with document support"""

    __tablename__ = "projects"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text)

    # Project status and stage tracking
    status = Column(String(20), default='active')  # active, completed, archived
    current_stage = Column(JSON)  # Track current FPS stage

    # Foreign keys
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False)

    # Relationships
    user = relationship("User", back_populates="projects")
    documents = relationship("Document", back_populates="project", cascade="all, delete-orphan")
    facts = relationship("Fact", back_populates="project", cascade="all, delete-orphan")
    problems = relationship("Problem", back_populates="project", cascade="all, delete-orphan")


class Problem(Base, TimestampMixin):
    """Problem model for FPS analysis"""

    __tablename__ = "problems"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text)
    priority = Column(String(20), default='medium')  # low, medium, high, critical
    impact = Column(Integer, default=5)  # 1-10
    urgency = Column(Integer, default=5)  # 1-10
    complexity = Column(Integer, default=5)  # 1-10
    status = Column(String(20), default='identified')  # identified, analyzing, analyzed, prioritized

    # JSON fields for symptoms and root causes
    symptoms = Column(JSON, default=list)
    root_causes = Column(JSON, default=list)

    # Foreign keys
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False)

    # Relationships
    project = relationship("Project", back_populates="problems")