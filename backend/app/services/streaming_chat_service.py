import asyncio
import json
import logging
import time
from typing import Any, AsyncGenerator, Dict, List, Optional
from sqlmodel import Session, select
from sqlalchemy import text

from app.models.message import Message, MessageRole, MessageStatus
from app.repositories.message_repo import MessageRepo
from app.services.retriever import get_langchain_retriever
from app.services.session_lock import get_session_lock_service
from app.core.config import settings

# LangChain imports
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.messages import HumanMessage, AIMessage
from langchain_openai import ChatOpenAI

logger = logging.getLogger(__name__)

class StreamingChatService:
    
    def __init__(self):
        self.session_lock_service = get_session_lock_service()
        self.batch_size = 20  # Tokens to batch before DB update
        self.batch_interval = 0.25  # Seconds between DB updates
    
    async def stream_message(
        self,
        db: Session,
        session_id: str,
        text: str,
        top_k: int = 8,
        filters: Optional[Dict] = None
    ) -> AsyncGenerator[Dict[str, Any], None]:
        if not text or not text.strip():
            yield {
                "event": "error",
                "data": {"error": "Message text cannot be empty"}
            }
            return
        
        text = text.strip()
        logger.info(f"Starting streaming for session {session_id}: '{text[:100]}...'")
        
        # Check if session is already locked
        if await self.session_lock_service.is_locked(session_id):
            yield {
                "event": "error", 
                "data": {"error": "Another message is currently being processed for this session"}
            }
            return
        
        # Acquire session lock
        async with self.session_lock_service.session_lock(session_id, timeout=60) as locked:
            if not locked:
                yield {
                    "event": "error",
                    "data": {"error": "Could not acquire session lock. Please try again."}
                }
                return
            
            try:
                # Process the streaming message
                async for event in self._process_streaming_message(
                    db, session_id, text, top_k, filters
                ):
                    yield event
                    
            except Exception as e:
                logger.error(f"Error in streaming service: {e}")
                yield {
                    "event": "error",
                    "data": {"error": "An error occurred processing your message"}
                }
    
    async def _process_streaming_message(
        self,
        db: Session,
        session_id: str,
        text: str,
        top_k: int,
        filters: Optional[Dict]
    ) -> AsyncGenerator[Dict[str, Any], None]:
        
        start_time = time.time()
        
        try:
            # 1️⃣ Store user message
            user_msg = MessageRepo.create(
                db=db,
                session_id=session_id,
                role=MessageRole.USER,
                content=text,
                status=MessageStatus.CREATED
            )
            
            yield {
                "event": "user_message",
                "data": {
                    "message_id": user_msg.id,
                    "content": text,
                    "timestamp": user_msg.created_at.isoformat()
                }
            }
            
            # 2️⃣ Create bot message placeholder
            bot_msg = MessageRepo.create(
                db=db,
                session_id=session_id,
                role=MessageRole.BOT,
                content=None,
                content_partial="",
                status=MessageStatus.STREAMING,
                model=settings.OPENAI_CHAT_MODEL
            )
            
            yield {
                "event": "message_start",
                "data": {
                    "message_id": bot_msg.id,
                    "timestamp": bot_msg.created_at.isoformat()
                }
            }
            
            # 3️⃣ Get conversation history
            chat_history = await self._get_conversation_history(db, session_id)
            
            # 4️⃣ Retrieve relevant documents
            yield {"event": "retrieval_start", "data": {}}
            
            retriever = get_langchain_retriever(top_k=top_k, filters=filters)
            retrieved_docs = await retriever.ainvoke(text)
            
            sources = []
            for doc in retrieved_docs:
                metadata = doc.metadata or {}
                sources.append({
                    "id": metadata.get("id", "unknown"),
                    "source": metadata.get("source", "Unknown Source"),
                    "category": metadata.get("category", "General"),
                    "score": metadata.get("score", 0.0),
                    "snippet": doc.page_content[:300] + "..." if len(doc.page_content) > 300 else doc.page_content,
                    "metadata": metadata
                })
            
            yield {
                "event": "retrieval_complete",
                "data": {
                    "retrieved_count": len(sources),
                    "sources": sources
                }
            }
            
            # 5️⃣ Stream LLM response
            async for event in self._stream_llm_response(
                db, bot_msg, text, chat_history, retrieved_docs, sources
            ):
                yield event
                
        except Exception as e:
            logger.error(f"Error processing streaming message: {e}")
            yield {
                "event": "error",
                "data": {"error": str(e)}
            }
    
    async def _stream_llm_response(
        self,
        db: Session,
        bot_msg: Message,
        user_text: str,
        chat_history: List,
        retrieved_docs: List,
        sources: List[Dict]
    ) -> AsyncGenerator[Dict[str, Any], None]:
        
        try:
            # Create LLM with streaming
            llm = ChatOpenAI(
                model=settings.OPENAI_CHAT_MODEL,
                temperature=0.0,
                api_key=settings.OPENAI_API_KEY,
                max_tokens=800,
                streaming=True
            )
            
            # Create prompt with context
            context = "\n\n".join([doc.page_content for doc in retrieved_docs])
            
            prompt = ChatPromptTemplate.from_messages([
                ("system", settings.SYSTEM_PROMPT),
                MessagesPlaceholder("chat_history"),
                ("human", f"""Context information:
{context}

Question: {user_text}

Please provide a helpful and accurate answer based on the context. Always cite your sources when referencing specific information.""")
            ])
            
            # Create chain
            chain = prompt | llm
            
            # Stream response
            partial_content = ""
            token_buffer = ""
            last_update_time = time.time()
            total_tokens = 0
            
            async for chunk in chain.astream({
                "chat_history": chat_history,
            }):
                # Check for cancellation
                if await self.session_lock_service.check_cancellation_flag(
                    bot_msg.session_id, bot_msg.id
                ):
                    await self._handle_cancellation(db, bot_msg, partial_content)
                    yield {
                        "event": "cancelled",
                        "data": {
                            "message_id": bot_msg.id,
                            "partial_content": partial_content
                        }
                    }
                    return
                
                if chunk.content:
                    token = chunk.content
                    token_buffer += token
                    partial_content += token
                    total_tokens += 1
                    
                    # Emit token event
                    yield {
                        "event": "token",
                        "data": {
                            "message_id": bot_msg.id,
                            "token": token,
                            "partial_content": partial_content
                        }
                    }
                    
                    # Batch database updates
                    current_time = time.time()
                    if (len(token_buffer) >= self.batch_size or 
                        current_time - last_update_time >= self.batch_interval):
                        
                        await self._update_partial_content(
                            db, bot_msg.id, partial_content, bot_msg.stream_version + 1
                        )
                        
                        token_buffer = ""
                        last_update_time = current_time
                        bot_msg.stream_version += 1
            
            # Final database update
            await self._finalize_message(
                db, bot_msg.id, partial_content, total_tokens, sources
            )
            
            yield {
                "event": "done",
                "data": {
                    "message_id": bot_msg.id,
                    "final_content": partial_content,
                    "tokens": total_tokens,
                    "sources": sources
                }
            }
            
        except Exception as e:
            logger.error(f"Error streaming LLM response: {e}")
            await self._handle_error(db, bot_msg, str(e))
            yield {
                "event": "error",
                "data": {
                    "message_id": bot_msg.id,
                    "error": str(e)
                }
            }
    
    async def _get_conversation_history(
        self, 
        db: Session, 
        session_id: str, 
        max_messages: int = 10
    ) -> List:
        try:
            messages = MessageRepo.list_history(
                db=db,
                session_id=session_id,
                limit=max_messages
            )
            
            history = []
            for msg in messages:
                content = msg.get_display_content()
                if content:
                    if msg.role == MessageRole.USER:
                        history.append(HumanMessage(content=content))
                    elif msg.role == MessageRole.BOT:
                        history.append(AIMessage(content=content))
            
            return history[-max_messages:]
            
        except Exception as e:
            logger.error(f"Error loading conversation history: {e}")
            return []
    
    async def _update_partial_content(
        self, 
        db: Session, 
        message_id: str, 
        partial_content: str, 
        stream_version: int
    ):
        try:
            # Use ORM instead of raw SQL for better compatibility
            from app.repositories.message_repo import MessageRepo
            
            success = MessageRepo.update_partial_content(
                db=db,
                message_id=message_id,
                partial_content=partial_content,
                stream_version=stream_version
            )
            
            if not success:
                logger.warning(f"Failed to update partial content for message {message_id}")
            
        except Exception as e:
            logger.error(f"Error updating partial content: {e}")
            db.rollback()
    
    async def _finalize_message(
        self,
        db: Session,
        message_id: str,
        final_content: str,
        tokens: int,
        sources: List[Dict]
    ):
        try:
            # Use MessageRepo for consistency
            from app.repositories.message_repo import MessageRepo
            
            vector_refs = {
                "hits": sources,
                "total_tokens": tokens,
                "model": settings.OPENAI_CHAT_MODEL,
                "langchain_version": "streaming"
            }
            
            success = MessageRepo.finalize_message(
                db=db,
                message_id=message_id,
                final_content=final_content,
                tokens=tokens,
                vector_refs=vector_refs
            )
            
            if not success:
                logger.warning(f"Failed to finalize message {message_id}")
                
        except Exception as e:
            logger.error(f"Error finalizing message: {e}")
            db.rollback()
    
    async def _handle_cancellation(
        self, 
        db: Session, 
        bot_msg: Message, 
        partial_content: str
    ):
        try:
            bot_msg.content = partial_content
            bot_msg.content_partial = partial_content
            bot_msg.status = MessageStatus.CANCELLED
            bot_msg.updated_at = bot_msg.created_at.__class__.utcnow()
            
            db.add(bot_msg)
            db.commit()
            
            # Clear cancellation flag
            await self.session_lock_service.clear_cancellation_flag(bot_msg.session_id)
            
        except Exception as e:
            logger.error(f"Error handling cancellation: {e}")
            db.rollback()
    
    async def _handle_error(self, db: Session, bot_msg: Message, error: str):
        try:
            bot_msg.content = "I'm sorry, I encountered an error processing your request."
            bot_msg.content_partial = bot_msg.content
            bot_msg.status = MessageStatus.FAILED
            bot_msg.updated_at = bot_msg.created_at.__class__.utcnow()
            bot_msg.vector_refs = {"error": error}
            
            db.add(bot_msg)
            db.commit()
            
        except Exception as e:
            logger.error(f"Error handling streaming error: {e}")
            db.rollback()
    
    async def cancel_message(
        self, 
        db: Session, 
        session_id: str, 
        message_id: str
    ) -> bool:
        try:
            # Check if message exists and is streaming
            message = db.get(Message, message_id)
            if not message or message.session_id != session_id:
                return False
            
            if not message.is_streaming():
                return False
            
            # Set cancellation flag
            success = await self.session_lock_service.set_cancellation_flag(
                session_id, message_id
            )
            
            logger.info(f"Cancellation requested for message {message_id}: {success}")
            return success
            
        except Exception as e:
            logger.error(f"Error requesting cancellation: {e}")
            return False

# Global streaming chat service instance
_streaming_chat_service: Optional[StreamingChatService] = None

def get_streaming_chat_service() -> StreamingChatService:
    global _streaming_chat_service
    if _streaming_chat_service is None:
        _streaming_chat_service = StreamingChatService()
    return _streaming_chat_service
