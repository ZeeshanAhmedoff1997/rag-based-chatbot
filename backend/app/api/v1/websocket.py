"""
WebSocket endpoint for real-time chat streaming.
"""

import json
import logging
from typing import Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from sqlmodel import Session
from app.db.session import get_session
from app.services.chat_service import ChatService
from app.models.session import Session as ChatSession
from app.models.message import MessageStatus

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/ws", tags=["websocket"])


class ConnectionManager:
    """Manage WebSocket connections"""
    
    def __init__(self):
        self.active_connections: dict[str, WebSocket] = {}
    
    async def connect(self, websocket: WebSocket, session_id: str):
        await websocket.accept()
        self.active_connections[session_id] = websocket
        logger.info(f"WebSocket connected for session {session_id}")
    
    def disconnect(self, session_id: str):
        if session_id in self.active_connections:
            del self.active_connections[session_id]
            logger.info(f"WebSocket disconnected for session {session_id}")
    
    async def send_message(self, session_id: str, message: dict):
        if session_id in self.active_connections:
            await self.active_connections[session_id].send_json(message)


manager = ConnectionManager()


@router.websocket("/chat/{session_id}")
async def websocket_chat_endpoint(
    websocket: WebSocket,
    session_id: str,
):
    """
    WebSocket endpoint for streaming chat messages.
    
    Message format (client -> server):
    {
        "type": "message",
        "text": "user message",
        "top_k": 5,
        "filters": {}
    }
    
    Message format (server -> client):
    {
        "type": "start" | "token" | "complete" | "error",
        "content": "...",
        "message_id": "...",
        "metadata": {}
    }
    """
    
    # Get database session (we need to handle this differently for WebSocket)
    from app.db.session import engine
    from sqlmodel import Session as DBSession
    
    try:
        await manager.connect(websocket, session_id)
        logger.info(f"WebSocket connected for session {session_id}")
        
        # Send a connection confirmation
        await websocket.send_json({
            "type": "connected",
            "session_id": session_id
        })
        
        while True:
            # Receive message from client
            data = await websocket.receive_json()
            
            if data.get("type") == "message":
                text = data.get("text", "").strip()
                top_k = data.get("top_k", 8)
                filters = data.get("filters", {})
                
                if not text:
                    await websocket.send_json({
                        "type": "error",
                        "content": "Message text cannot be empty"
                    })
                    continue
                
                # Process message with streaming
                try:
                    with DBSession(engine) as db:
                        # Validate session exists before processing
                        chat_session = db.get(ChatSession, session_id)
                        if not chat_session:
                            await websocket.send_json({
                                "type": "error",
                                "content": f"Session {session_id} not found"
                            })
                            continue
                        
                        # Stream the response
                        async for chunk in ChatService.handle_message_stream(
                            db=db,
                            session_id=session_id,
                            text=text,
                            top_k=top_k,
                            filters=filters
                        ):
                            await websocket.send_json(chunk)
                        
                except Exception as e:
                    logger.error(f"Error processing message: {e}")
                    await websocket.send_json({
                        "type": "error",
                        "content": f"Error processing message: {str(e)}"
                    })
            
            elif data.get("type") == "ping":
                # Respond to ping with pong
                await websocket.send_json({"type": "pong"})
            
            else:
                await websocket.send_json({
                    "type": "error",
                    "content": f"Unknown message type: {data.get('type')}"
                })
    
    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected for session {session_id}")
        manager.disconnect(session_id)
    
    except Exception as e:
        logger.error(f"WebSocket error for session {session_id}: {e}", exc_info=True)
        manager.disconnect(session_id)
        try:
            await websocket.send_json({
                "type": "error",
                "content": f"An unexpected error occurred: {str(e)}"
            })
        except Exception as send_error:
            logger.error(f"Failed to send error message: {send_error}")

