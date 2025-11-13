from sqlmodel import SQLModel, Field, Column
from sqlalchemy import JSON
from datetime import datetime
import uuid
from typing import Optional, Dict, Any


class Document(SQLModel, table=True):
    __tablename__ = "document"
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    company_id: Optional[str] = Field(default=None, foreign_key="company.id")
    title: str
    doc_type: str = Field(default="s3_file")  # s3_file, text, etc.
    category: Optional[str] = None
    s3_path: Optional[str] = None  # Required for s3_file, None for text documents
    status: str = Field(default="pending")  # pending | processing | indexed | failed | reindexing
    created_at: datetime = Field(default_factory=datetime.utcnow)
    indexed_at: Optional[datetime] = None
    error_message: Optional[str] = None  # Store error details if processing fails
    doc_metadata: Dict[str, Any] = Field(default_factory=dict, sa_column=Column(JSON))
    
    # LangChain integration fields
    total_chunks: Optional[int] = None
    vector_ids: Optional[list] = Field(default_factory=list, sa_column=Column(JSON))
    embedding_model: Optional[str] = None
    chunking_strategy: Optional[str] = None
