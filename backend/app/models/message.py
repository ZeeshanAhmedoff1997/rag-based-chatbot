from sqlmodel import SQLModel, Field, Column
from sqlalchemy import JSON, Text
from datetime import datetime
from typing import Optional
from enum import Enum
import uuid


class MessageRole(str, Enum):
    USER = "user"
    BOT = "bot"
    SYSTEM = "system"


class MessageStatus(str, Enum):
    CREATED = "created"
    STREAMING = "streaming"
    DONE = "done"
    FAILED = "failed"
    CANCELLED = "cancelled"


class Message(SQLModel, table=True):
    __tablename__ = "message"
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    session_id: str = Field(foreign_key="sessions.id", index=True, nullable=False)
    role: MessageRole = Field(description="Message role (user, bot, system)")
    
    # Content fields for streaming support
    content: Optional[str] = Field(default=None, sa_column=Column(Text), description="Final content after streaming completes")
    content_partial: Optional[str] = Field(default="", sa_column=Column(Text), description="Current partial content during streaming")
    
    # Status and metadata
    status: MessageStatus = Field(default=MessageStatus.CREATED, description="Processing status")
    vector_refs: Optional[dict] = Field(default=None, sa_column=Column(JSON), description="RAG retrieval metadata")
    
    # LLM metadata
    model: Optional[str] = Field(default=None, description="LLM model used for generation")
    tokens: Optional[int] = Field(default=None, description="Total tokens in response")
    
    # Timestamps
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Streaming concurrency control
    stream_version: int = Field(default=0, description="Optimistic concurrency counter for streaming updates")
    
    def get_display_content(self) -> str:
        if self.status == MessageStatus.STREAMING and self.content_partial:
            return self.content_partial
        return self.content or self.content_partial or ""
    
    def is_streaming(self) -> bool:
        return self.status == MessageStatus.STREAMING
    
    def is_complete(self) -> bool:
        return self.status in [MessageStatus.DONE, MessageStatus.FAILED, MessageStatus.CANCELLED]
