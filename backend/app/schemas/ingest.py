from typing import Dict, Any, List, Optional
from datetime import datetime
from pydantic import BaseModel, Field, validator

class IngestTextRequest(BaseModel):
    
    text: str = Field(..., min_length=1, description="Text content to ingest")
    source_name: str = Field(..., min_length=1, description="Name/identifier for the text source")
    content_type: str = Field(default="text", description="Type of content for smart chunking")
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="Additional metadata")
    company_id: Optional[str] = Field(default=None, description="Company ID for multi-tenant support")
    
    @validator('text')
    def validate_text_length(cls, v):
        if len(v.strip()) < 10:
            raise ValueError("Text must be at least 10 characters long")
        if len(v) > 1_000_000:  # 1MB limit
            raise ValueError("Text too long. Maximum 1MB")
        return v.strip()
    
    @validator('content_type')
    def validate_content_type(cls, v):
        allowed_types = [
            "text", "markdown", "html", "code", "python", "javascript", 
            "sql", "legal", "contract", "financial", "report", "pdf"
        ]
        if v not in allowed_types:
            raise ValueError(f"Content type must be one of: {', '.join(allowed_types)}")
        return v

class IngestFileRequest(BaseModel):
    
    chunking_strategy: str = Field(default="smart", description="Chunking strategy to use")
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="Additional metadata")
    company_id: Optional[str] = Field(default=None, description="Company ID for multi-tenant support")
    
    @validator('chunking_strategy')
    def validate_chunking_strategy(cls, v):
        allowed_strategies = ["smart", "recursive", "token", "character", "markdown"]
        if v not in allowed_strategies:
            raise ValueError(f"Chunking strategy must be one of: {', '.join(allowed_strategies)}")
        return v

class BatchIngestRequest(BaseModel):
    
    chunking_strategy: str = Field(default="smart", description="Chunking strategy to use")
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="Common metadata for all files")
    company_id: Optional[str] = Field(default=None, description="Company ID for multi-tenant support")
    max_concurrent: int = Field(default=3, ge=1, le=10, description="Maximum concurrent ingestions")

class ProcessingStats(BaseModel):
    
    file_size_bytes: Optional[int] = Field(default=None, description="Original file size in bytes")
    total_characters: int = Field(..., description="Total characters processed")
    avg_chunk_size: int = Field(..., description="Average chunk size in characters")

class IngestResponse(BaseModel):
    
    status: str = Field(..., description="Ingestion status")
    document_id: str = Field(..., description="Generated document ID")
    file_path: Optional[str] = Field(default=None, description="Original file path")
    source_name: Optional[str] = Field(default=None, description="Source name for text ingestion")
    total_chunks: int = Field(..., description="Number of chunks created")
    total_embeddings: int = Field(..., description="Number of embeddings generated")
    vector_ids: List[str] = Field(..., description="List of vector IDs in Pinecone")
    chunking_strategy: Optional[str] = Field(default=None, description="Chunking strategy used")
    content_type: Optional[str] = Field(default=None, description="Content type detected/specified")
    processing_stats: Optional[ProcessingStats] = Field(default=None, description="Processing statistics")
    original_filename: Optional[str] = Field(default=None, description="Original filename for uploads")

class IngestError(BaseModel):
    
    status: str = Field(default="error", description="Error status")
    file_path: Optional[str] = Field(default=None, description="File path that failed")
    source_name: Optional[str] = Field(default=None, description="Source name that failed")
    error: str = Field(..., description="Error message")
    error_type: Optional[str] = Field(default=None, description="Type of error")

class BatchIngestResponse(BaseModel):
    
    total_files: int = Field(..., description="Total number of files processed")
    successful_ingestions: int = Field(..., description="Number of successful ingestions")
    failed_ingestions: int = Field(..., description="Number of failed ingestions")
    results: List[Dict[str, Any]] = Field(..., description="Individual ingestion results")
    
    @property
    def success_rate(self) -> float:
        if self.total_files == 0:
            return 0.0
        return (self.successful_ingestions / self.total_files) * 100

class DocumentStatus(BaseModel):
    
    document_id: str = Field(..., description="Document ID")
    title: str = Field(..., description="Document title")
    doc_type: str = Field(..., description="Document type")
    source: str = Field(..., description="Document source")
    created_at: str = Field(..., description="Creation timestamp")
    metadata: Dict[str, Any] = Field(..., description="Document metadata")
    status: str = Field(..., description="Document status")

class DeleteResponse(BaseModel):
    
    status: str = Field(..., description="Deletion status")
    message: str = Field(..., description="Deletion message")
    vectors_deleted: int = Field(..., description="Number of vectors deleted from Pinecone")

# Validation schemas for different content types
class FinancialDocumentMetadata(BaseModel):
    
    document_type: str = Field(..., description="Type of financial document")
    fiscal_year: Optional[int] = Field(default=None, description="Fiscal year")
    quarter: Optional[str] = Field(default=None, description="Quarter (Q1, Q2, Q3, Q4)")
    company_ticker: Optional[str] = Field(default=None, description="Stock ticker symbol")
    currency: Optional[str] = Field(default="USD", description="Currency code")

class LegalDocumentMetadata(BaseModel):
    
    document_type: str = Field(..., description="Type of legal document")
    jurisdiction: Optional[str] = Field(default=None, description="Legal jurisdiction")
    effective_date: Optional[str] = Field(default=None, description="Effective date")
    expiration_date: Optional[str] = Field(default=None, description="Expiration date")
    parties: Optional[List[str]] = Field(default=None, description="Parties involved")

# S3-based ingestion schemas
class PresignRequest(BaseModel):
    
    file_name: str = Field(..., min_length=1, description="Name of the file to upload")
    content_type: str = Field(..., description="MIME type of the file")
    category: Optional[str] = Field(default=None, description="Document category")
    company_id: Optional[str] = Field(default=None, description="Company ID for multi-tenant support")
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="Additional metadata")
    
    @validator('file_name')
    def validate_file_name(cls, v):
        if not v.strip():
            raise ValueError("File name cannot be empty")
        # Basic security check
        if any(char in v for char in ['..', '/', '\\']):
            raise ValueError("File name contains invalid characters")
        return v.strip()

class UploadData(BaseModel):
    
    url: str = Field(..., description="S3 presigned POST URL")
    fields: Dict[str, str] = Field(..., description="Form fields for S3 upload")

class PresignResponse(BaseModel):
    
    upload: UploadData = Field(..., description="Upload data for S3")
    document_id: str = Field(..., description="Generated document ID")
    expires_in: int = Field(..., description="URL expiration time in seconds")

class CompleteUploadRequest(BaseModel):
    
    additional_metadata: Optional[Dict[str, Any]] = Field(default=None, description="Additional metadata to store")

class DocumentStatusResponse(BaseModel):
    
    document_id: str = Field(..., description="Document ID")
    title: str = Field(..., description="Document title")
    category: Optional[str] = Field(default=None, description="Document category")
    status: str = Field(..., description="Processing status")
    created_at: datetime = Field(..., description="Creation timestamp")
    indexed_at: Optional[datetime] = Field(default=None, description="Indexing completion timestamp")
    error_message: Optional[str] = Field(default=None, description="Error message if processing failed")
    total_chunks: Optional[int] = Field(default=None, description="Number of chunks created")
    embedding_model: Optional[str] = Field(default=None, description="Embedding model used")
    chunking_strategy: Optional[str] = Field(default=None, description="Chunking strategy used")
    metadata: Dict[str, Any] = Field(..., description="Document metadata")

class TechnicalDocumentMetadata(BaseModel):
    
    document_type: str = Field(..., description="Type of technical document")
    version: Optional[str] = Field(default=None, description="Document version")
    technology_stack: Optional[List[str]] = Field(default=None, description="Technologies covered")
    difficulty_level: Optional[str] = Field(default=None, description="Difficulty level")
    last_updated: Optional[str] = Field(default=None, description="Last update date")
