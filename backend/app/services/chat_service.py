import logging
import asyncio
from typing import Any, Dict, List, Optional
from sqlmodel import Session
from app.repositories.message_repo import MessageRepo
from app.services.retriever import get_langchain_retriever
from app.models.message import Message
from app.core.config import settings

# Modern LangChain imports
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.messages import HumanMessage, AIMessage
from langchain_core.runnables import RunnablePassthrough, RunnableLambda
from langchain_core.output_parsers import StrOutputParser
from langchain_openai import ChatOpenAI
from langchain.chains import create_retrieval_chain
from langchain.chains.combine_documents import create_stuff_documents_chain

logger = logging.getLogger(__name__)

class DatabaseConversationMemory:
    
    def __init__(self, db: Session, session_id: str, max_messages: int = 10):
        self.db = db
        self.session_id = session_id
        self.max_messages = max_messages
    
    def get_conversation_history(self) -> List[Dict[str, str]]:
        try:
            messages = MessageRepo.list_history(
                db=self.db, 
                session_id=self.session_id, 
                limit=self.max_messages
            )
            
            history = []
            for msg in messages:
                if msg.role == "user":
                    history.append(HumanMessage(content=msg.content))
                elif msg.role == "bot":
                    history.append(AIMessage(content=msg.content))
            
            return history[-self.max_messages:]  # Keep only recent messages
            
        except Exception as e:
            logger.error(f"Error loading conversation history: {e}")
            return []

class ChatService:
    @staticmethod
    async def handle_message_stream(
        db: Session,
        session_id: str,
        text: str,
        top_k: int = 8,
        filters: Optional[Dict] = None
    ):
        """
        Stream chat responses token by token via WebSocket.
        Yields chunks in the format:
        {
            "type": "token" | "complete" | "error",
            "content": "...",
            "message_id": "...",
            "metadata": {}
        }
        """
        if not text or not text.strip():
            yield {
                "type": "error",
                "content": "Message text cannot be empty"
            }
            return
        
        text = text.strip()
        logger.info(f"Processing streaming message for session {session_id}: '{text[:100]}...'")
        
        user_msg = None
        bot_msg = None
        accumulated_content = ""
        
        try:
            # 1️⃣ Store user message
            user_msg = MessageRepo.create(
                db=db,
                session_id=session_id,
                role="user",
                content=text,
                status="created"
            )
            
            # 2️⃣ Get conversation memory
            memory = DatabaseConversationMemory(db, session_id)
            chat_history = memory.get_conversation_history()
            
            # 3️⃣ Create LangChain retriever
            retriever = get_langchain_retriever(top_k=top_k, filters=filters)
            
            # 4️⃣ Create LLM with streaming
            llm = ChatOpenAI(
                model=settings.OPENAI_CHAT_MODEL,
                temperature=0.0,
                api_key=settings.OPENAI_API_KEY,
                max_tokens=800,
                streaming=True  # Enable streaming
            )
            
            # 5️⃣ Create RAG chain
            system_prompt = ChatPromptTemplate.from_messages([
                ("system", settings.SYSTEM_PROMPT),
                MessagesPlaceholder("chat_history"),
                ("human", """Context information:
{context}

Question: {input}

Please provide a helpful and accurate answer based on the context. Always cite your sources when referencing specific information.""")
            ])
            
            question_answer_chain = create_stuff_documents_chain(llm, system_prompt)
            rag_chain = create_retrieval_chain(retriever, question_answer_chain)
            
            # 6️⃣ Get retrieved documents first (non-streaming)
            # We need to retrieve documents before streaming
            retrieved_docs = await retriever.ainvoke(text)
            
            # Process retrieved documents for metadata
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
            
            # Create placeholder bot message
            bot_msg = MessageRepo.create(
                db=db,
                session_id=session_id,
                role="bot",
                content="",
                content_partial="",
                status="streaming",
                vector_refs={
                    "hits": sources,
                    "query": text,
                    "top_k": top_k,
                    "langchain_version": "modern",
                    "model": settings.OPENAI_CHAT_MODEL
                },
                model=settings.OPENAI_CHAT_MODEL
            )
            
            # Send initial metadata
            yield {
                "type": "start",
                "message_id": bot_msg.id,
                "user_message_id": user_msg.id,
                "retrieved": sources
            }
            
            # 7️⃣ Stream the response
            async for chunk in rag_chain.astream({
                "input": text,
                "chat_history": chat_history
            }):
                # Extract answer from chunk
                if "answer" in chunk:
                    token = chunk["answer"]
                    if token:
                        accumulated_content += token
                        
                        # Update partial content in database (less frequently to reduce DB load)
                        if len(accumulated_content) % 50 == 0 or len(token) > 10:
                            MessageRepo.update_partial_content(
                                db=db,
                                message_id=bot_msg.id,
                                partial_content=accumulated_content
                            )
                        
                        # Add a small delay to slow down streaming for better readability
                        await asyncio.sleep(0.03)  # 30ms delay between tokens
                        
                        # Yield token to client
                        yield {
                            "type": "token",
                            "content": token,
                            "message_id": bot_msg.id
                        }
            
            # 8️⃣ Finalize message
            bot_msg.content = accumulated_content
            bot_msg.status = "done"
            bot_msg.content_partial = ""
            db.add(bot_msg)
            db.commit()
            
            # Send completion event
            yield {
                "type": "complete",
                "message_id": bot_msg.id,
                "content": accumulated_content,
                "retrieved": sources
            }
            
            logger.info(f"Completed streaming response for session {session_id}")
            
        except Exception as e:
            logger.error(f"Error in streaming message: {e}")
            
            # Mark bot message as failed if it exists
            if bot_msg:
                bot_msg.status = "failed"
                bot_msg.content = accumulated_content or "Error generating response"
                db.add(bot_msg)
                db.commit()
            
            yield {
                "type": "error",
                "content": f"Error processing message: {str(e)}",
                "message_id": bot_msg.id if bot_msg else None
            }
    
    @staticmethod
    async def handle_message(
        db: Session, 
        session_id: str, 
        text: str, 
        top_k: int = 8, 
        filters: Optional[Dict] = None
    ) -> Dict[str, Any]:
        if not text or not text.strip():
            raise ValueError("Message text cannot be empty")
        
        text = text.strip()
        logger.info(f"Processing LangChain message for session {session_id}: '{text[:100]}...'")
        
        try:
            # Store user message
            user_msg = MessageRepo.create(
                db=db, 
                session_id=session_id, 
                role="user", 
                content=text, 
                status="created"
            )
            logger.info(f"Stored user message: {user_msg.id}")

            # 2️⃣ Get conversation memory
            memory = DatabaseConversationMemory(db, session_id)
            chat_history = memory.get_conversation_history()

            # 3️⃣ Create LangChain retriever
            retriever = get_langchain_retriever(top_k=top_k, filters=filters)

            # 4️⃣ Create LLM
            llm = ChatOpenAI(
                model=settings.OPENAI_CHAT_MODEL,
                temperature=0.0,
                api_key=settings.OPENAI_API_KEY,
                max_tokens=800
            )

            # 5️⃣ Create modern RAG chain with conversation history
            system_prompt = ChatPromptTemplate.from_messages([
                ("system", settings.SYSTEM_PROMPT),
                MessagesPlaceholder("chat_history"),
                ("human", """Context information:
{context}

Question: {input}

Please provide a helpful and accurate answer based on the context. Always cite your sources when referencing specific information.""")
            ])

            # Create document processing chain
            question_answer_chain = create_stuff_documents_chain(llm, system_prompt)
            
            # Create retrieval chain
            rag_chain = create_retrieval_chain(retriever, question_answer_chain)

            # 6️⃣ Execute the chain
            response = await rag_chain.ainvoke({
                "input": text,
                "chat_history": chat_history
            })

            answer = response["answer"]
            source_documents = response.get("context", [])

            # 7️⃣ Process retrieved documents
            sources = []
            for doc in source_documents:
                metadata = doc.metadata or {}
                sources.append({
                    "id": metadata.get("id", "unknown"),
                    "source": metadata.get("source", "Unknown Source"),
                    "category": metadata.get("category", "General"),
                    "score": metadata.get("score", 0.0),
                    "snippet": doc.page_content[:300] + "..." if len(doc.page_content) > 300 else doc.page_content,
                    "metadata": metadata
                })

            logger.info(f"LangChain retrieved {len(sources)} documents")

            # 8️⃣ Store bot message with enhanced metadata
            bot_msg = MessageRepo.create(
                db=db,
                session_id=session_id,
                role="bot",
                content=answer,
                status="completed",
                vector_refs={
                    "hits": sources,
                    "query": text,
                    "top_k": top_k,
                    "langchain_version": "modern",
                    "model": settings.OPENAI_CHAT_MODEL
                }
            )
            logger.info(f"Stored bot message: {bot_msg.id}")

            return {
                "answer": answer,
                "message": bot_msg,
                "retrieved": sources
            }

        except Exception as e:
            logger.error(f"Error in LangChain chat service: {e}")
            # Store error message for user
            try:
                error_msg = MessageRepo.create(
                    db=db,
                    session_id=session_id,
                    role="bot",
                    content="I'm sorry, I encountered an error processing your request. Please try again.",
                    status="error"
                )
                return {
                    "answer": "I'm sorry, I encountered an error processing your request. Please try again.",
                    "message": error_msg,
                    "retrieved": []
                }
            except Exception:
                # If we can't store error message, re-raise original error
                raise e
