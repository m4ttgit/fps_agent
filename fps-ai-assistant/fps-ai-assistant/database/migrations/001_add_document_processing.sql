-- Migration: Add Document Processing and AI Integration
-- Description: Creates tables for document processing, vector embeddings, and enhanced fact management
-- Date: 2024-10-21

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgvector extension for vector embeddings (if available)
-- Note: This requires pgvector to be installed
DO $$
BEGIN
    BEGIN
        CREATE EXTENSION IF NOT EXISTS vector;
        RAISE NOTICE 'pgvector extension enabled successfully';
    EXCEPTION
        WHEN OTHERS THEN
            RAISE NOTICE 'pgvector extension not available, using JSON fallback for vectors';
    END;
END $$;

-- Create Projects table (if not exists)
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(20) DEFAULT 'active',
    current_stage JSONB,
    user_id UUID NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Documents table
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    filename VARCHAR(255) NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100),
    file_size INTEGER,

    -- Processing status tracking
    processing_status VARCHAR(20) DEFAULT 'pending',
    processing_metadata JSONB,
    extraction_results JSONB,

    -- Vector embedding for semantic search (768 dimensions for text-embedding-004)
    -- Note: Uses VECTOR type if pgvector is available, otherwise JSON array
    embedding JSON, -- Will be VECTOR(768) if pgvector extension is available

    -- Error handling
    error_message TEXT,

    -- Timestamps
    processed_at TIMESTAMP,

    -- Foreign keys
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Document Chunks table for semantic search
CREATE TABLE IF NOT EXISTS document_chunks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,

    -- Chunk content and positioning
    content TEXT NOT NULL,
    chunk_index INTEGER NOT NULL,
    start_char INTEGER NOT NULL,
    end_char INTEGER NOT NULL,

    -- Metadata for processing
    metadata JSONB DEFAULT '{}',

    -- Vector embedding for semantic search
    -- Note: Uses VECTOR type if pgvector is available, otherwise JSON array
    embedding JSON, -- Will be VECTOR(768) if pgvector extension is available

    -- Similarity scoring for search results
    similarity_score FLOAT,

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create enhanced Facts table
CREATE TABLE IF NOT EXISTS facts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,

    -- Fact content and categorization
    content TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,

    -- Source tracking
    source_type VARCHAR(20) DEFAULT 'manual',
    source_id UUID, -- References document_id or chunk_id

    -- AI confidence and metadata
    confidence_score FLOAT DEFAULT 0.0,
    extraction_method VARCHAR(50),

    -- Verification and validation
    verified VARCHAR(20) DEFAULT 'unverified',
    verification_notes TEXT,

    -- Enhanced metadata
    entities JSONB,
    relationships JSONB,
    metadata JSONB DEFAULT '{}',

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance

-- Documents indexes
CREATE INDEX IF NOT EXISTS idx_documents_project_status ON documents(project_id, processing_status);
CREATE INDEX IF NOT EXISTS idx_documents_processing_status ON documents(processing_status);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents(created_at);

-- Document chunks indexes
CREATE INDEX IF NOT EXISTS idx_chunks_document_id ON document_chunks(document_id);
CREATE INDEX IF NOT EXISTS idx_chunks_chunk_index ON document_chunks(document_id, chunk_index);

-- Vector index for semantic search (requires pgvector extension)
-- Note: Only created if pgvector extension is available
DO $$
BEGIN
    BEGIN
        -- Try to create vector index if pgvector is available
        DROP INDEX IF EXISTS idx_chunks_embedding_similarity;
        CREATE INDEX IF NOT EXISTS idx_chunks_embedding_similarity ON document_chunks
        USING ivfflat ((embedding::vector(768)) vector_cosine_ops)
        WITH (lists = 100);
        RAISE NOTICE 'Vector index created successfully';
    EXCEPTION
        WHEN OTHERS THEN
            RAISE NOTICE 'Vector index not created (pgvector not available): %', SQLERRM;
    END;
END $$;

-- Facts indexes
CREATE INDEX IF NOT EXISTS idx_facts_project_category ON facts(project_id, category);
CREATE INDEX IF NOT EXISTS idx_facts_source_type ON facts(source_type);
CREATE INDEX IF NOT EXISTS idx_facts_confidence_score ON facts(confidence_score);
CREATE INDEX IF NOT EXISTS idx_facts_created_at ON facts(created_at);

-- Projects indexes
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);

-- Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_projects_updated_at ON projects;
CREATE TRIGGER update_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_documents_updated_at ON documents;
CREATE TRIGGER update_documents_updated_at
    BEFORE UPDATE ON documents
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_facts_updated_at ON facts;
CREATE TRIGGER update_facts_updated_at
    BEFORE UPDATE ON facts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE documents IS 'Enhanced document storage with AI processing capabilities';
COMMENT ON TABLE document_chunks IS 'Document content chunks with vector embeddings for semantic search';
COMMENT ON TABLE facts IS 'Enhanced facts with AI extraction metadata and confidence scoring';

COMMENT ON COLUMN documents.processing_status IS 'Current processing state: pending, processing, completed, failed';
COMMENT ON COLUMN documents.embedding IS 'Vector embedding for semantic document similarity';
COMMENT ON COLUMN document_chunks.embedding IS 'Vector embedding for semantic chunk similarity';
COMMENT ON COLUMN facts.confidence_score IS 'AI confidence score for fact extraction accuracy';
COMMENT ON COLUMN facts.extraction_method IS 'Method used to extract fact: gemini_pro, gemini_vision, ocr, manual';