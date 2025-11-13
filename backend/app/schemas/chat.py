from pydantic import BaseModel, Field
from typing import Optional, List, Any, Union
from datetime import datetime

class ChatRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=4000, description="Message text")
    top_k: Optional[int] = Field(default=8, ge=1, le=50, description="Number of documents to retrieve")
    filters: Optional[dict] = Field(default=None, description="Optional metadata filters")

class StreamingChatRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=4000, description="Message text")
    top_k: Optional[int] = Field(default=8, ge=1, le=50, description="Number of documents to retrieve")
    filters: Optional[dict] = Field(default=None, description="Optional metadata filters")

class MessageSchema(BaseModel):
    id: str
    session_id: str
    role: str
    content: Optional[str] = None
    content_partial: Optional[str] = None
    status: str
    model: Optional[str] = None
    tokens: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    vector_refs: Optional[Any] = None
    stream_version: Optional[int] = None
    
    # Computed field for display content
    @property
    def display_content(self) -> str:
        if self.status == "streaming" and self.content_partial:
            return self.content_partial
        return self.content or self.content_partial or ""

    model_config = {"from_attributes": True}

class ChatResponse(BaseModel):
    answer: str
    message: MessageSchema
    retrieved: List[dict]  # list of {id, score, metadata}

class StreamingEventData(BaseModel):
    pass

class UserMessageEventData(StreamingEventData):
    message_id: str
    content: str
    timestamp: str

class MessageStartEventData(StreamingEventData):
    message_id: str
    timestamp: str

class RetrievalCompleteEventData(StreamingEventData):
    retrieved_count: int
    sources: List[dict]

class TokenEventData(StreamingEventData):
    message_id: str
    token: str
    partial_content: str

class DoneEventData(StreamingEventData):
    message_id: str
    final_content: str
    tokens: int
    sources: List[dict]

class ErrorEventData(StreamingEventData):
    error: str
    message_id: Optional[str] = None

class CancelledEventData(StreamingEventData):
    message_id: str
    partial_content: str

class StreamingEvent(BaseModel):
    event: str = Field(..., description="Event type")
    data: Union[
        UserMessageEventData,
        MessageStartEventData, 
        RetrievalCompleteEventData,
        TokenEventData,
        DoneEventData,
        ErrorEventData,
        CancelledEventData,
        dict
    ] = Field(..., description="Event data")

class CancellationRequest(BaseModel):
    pass

class CancellationResponse(BaseModel):
    success: bool
    message: str
