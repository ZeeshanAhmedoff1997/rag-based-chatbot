import json
import logging
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlmodel import Session
from typing import List
from app.db.session import get_session
from app.schemas.chat import (
    ChatRequest, ChatResponse, MessageSchema, 
    StreamingChatRequest, CancellationRequest, CancellationResponse
)
from app.services.chat_service import ChatService
from app.services.streaming_chat_service import get_streaming_chat_service
from app.models.session import Session as ChatSession
from app.models.message import Message as MessageModel
from app.repositories.message_repo import MessageRepo

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/chat", tags=["chat"])

def get_chat_session_or_404(session_id: str, db: Session) -> ChatSession:
    if not session_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Session ID is required"
        )
    
    session = db.get(ChatSession, session_id)
    if not session:
        # Debug: Log session lookup failure with more details
        logger.error(f"Session {session_id} not found. Checking all sessions in database...")
        from sqlmodel import select
        all_sessions = db.exec(select(ChatSession)).all()
        logger.error(f"Found {len(all_sessions)} total sessions:")
        for s in all_sessions[:5]:  # Log first 5 sessions
            logger.error(f"  - Session {s.id} (user: {s.user_id})")
        if len(all_sessions) > 5:
            logger.error(f"  ... and {len(all_sessions) - 5} more sessions")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail=f"Session {session_id} not found"
        )
    
    # Note: Session status check removed - sessions table doesn't have status field yet
    
    return session

@router.post("/{session_id}/message", response_model=ChatResponse)
async def post_message(
    session_id: str, 
    payload: ChatRequest, 
    db: Session = Depends(get_session)
):
    logger.info(f"Received message for session {session_id}: '{payload.text[:100]}...'")
    
    try:
        # Validate session existence and status
        session = get_chat_session_or_404(session_id, db)
        
        # Validate payload
        if not payload.text or not payload.text.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Message text cannot be empty"
            )
        
        if payload.top_k and (payload.top_k <= 0 or payload.top_k > 50):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="top_k must be between 1 and 50"
            )
        
        # Process message through RAG pipeline
        result = await ChatService.handle_message(
            db=db, 
            session_id=session_id, 
            text=payload.text, 
            top_k=payload.top_k or 8, 
            filters=payload.filters
        )
        
        # Convert message to schema
        message: MessageModel = result["message"]
        message_schema = MessageSchema.model_validate(message)
        
        response = ChatResponse(
            answer=result["answer"], 
            message=message_schema, 
            retrieved=result["retrieved"]
        )
        
        logger.info(f"Successfully processed message for session {session_id}")
        return response
        
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except ValueError as e:
        logger.warning(f"Validation error: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"Unexpected error processing message: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred processing your message. Please try again."
        )

@router.get("/{session_id}/history", response_model=List[MessageSchema])
def get_history(
    session_id: str, 
    limit: int = 50, 
    offset: int = 0, 
    include_streaming: bool = True,
    db: Session = Depends(get_session)
):
    logger.info(f"Fetching history for session {session_id} (limit: {limit}, offset: {offset}, streaming: {include_streaming})")
    
    try:
        # Validate session existence
        get_chat_session_or_404(session_id, db)
        
        # Validate pagination parameters
        if limit <= 0 or limit > 100:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="limit must be between 1 and 100"
            )
        
        if offset < 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="offset must be non-negative"
            )
        
        # Fetch messages
        messages = MessageRepo.list_history(
            db=db, 
            session_id=session_id, 
            limit=limit, 
            offset=offset
        )
        
        # Filter out streaming messages if requested
        if not include_streaming:
            messages = [msg for msg in messages if not msg.is_streaming()]
        
        result = []
        for msg in messages:
            # Convert to schema and ensure proper content display
            msg_schema = MessageSchema.model_validate(msg)
            
            # Override content with display content for streaming messages
            if msg.is_streaming() and msg.content_partial:
                # For streaming messages, show partial content
                msg_schema.content = msg.content_partial
            elif msg.content:
                # For completed messages, show final content
                msg_schema.content = msg.content
            
            result.append(msg_schema)
        
        logger.info(f"Retrieved {len(result)} messages for session {session_id} (streaming: {sum(1 for m in result if m.status == 'streaming')})")
        return result
        
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except Exception as e:
        logger.error(f"Error fetching history: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred fetching chat history."
        )

@router.post("/{session_id}/message/stream")
async def stream_message(
    session_id: str,
    payload: StreamingChatRequest,
    db: Session = Depends(get_session)
):
    logger.info(f"Starting streaming for session {session_id}: '{payload.text[:100]}...'")
    
    try:
        # Validate session existence and status
        session = get_chat_session_or_404(session_id, db)
        
        # Create streaming response
        streaming_service = get_streaming_chat_service()
        
        async def event_generator():
            try:
                async for event in streaming_service.stream_message(
                    db=db,
                    session_id=session_id,
                    text=payload.text,
                    top_k=payload.top_k or 8,
                    filters=payload.filters
                ):
                    # Format as SSE
                    event_type = event.get("event", "message")
                    event_data = event.get("data", {})
                    
                    # Send SSE formatted event
                    yield f"event: {event_type}\n"
                    yield f"data: {json.dumps(event_data)}\n\n"
                    
            except Exception as e:
                logger.error(f"Error in streaming generator: {e}")
                yield f"event: error\n"
                yield f"data: {json.dumps({'error': 'Streaming error occurred'})}\n\n"
        
        return StreamingResponse(
            event_generator(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Headers": "Cache-Control"
            }
        )
        
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except Exception as e:
        logger.error(f"Unexpected error in streaming endpoint: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred starting the streaming response."
        )

@router.post("/{session_id}/message/{message_id}/cancel", response_model=CancellationResponse)
async def cancel_message(
    session_id: str,
    message_id: str,
    payload: CancellationRequest,
    db: Session = Depends(get_session)
):
    logger.info(f"Cancellation requested for session {session_id}, message {message_id}")
    
    try:
        # Validate session existence
        session = get_chat_session_or_404(session_id, db)
        
        # Request cancellation
        streaming_service = get_streaming_chat_service()
        success = await streaming_service.cancel_message(
            db=db,
            session_id=session_id,
            message_id=message_id
        )
        
        if success:
            return CancellationResponse(
                success=True,
                message="Cancellation requested successfully"
            )
        else:
            return CancellationResponse(
                success=False,
                message="Message not found, not streaming, or already completed"
            )
            
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except Exception as e:
        logger.error(f"Error requesting cancellation: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred requesting cancellation."
        )
