from sqlmodel import Session, select
from typing import List, Optional, Union
from datetime import datetime
from app.models.message import Message, MessageRole, MessageStatus
from app.models.session import Session as ChatSession
from app.repositories import session_repo

class MessageRepo:
    @staticmethod
    def create(
        db: Session, 
        session_id: str, 
        role: Union[str, MessageRole], 
        content: Optional[str] = None,
        content_partial: Optional[str] = None,
        status: Union[str, MessageStatus] = MessageStatus.CREATED,
        vector_refs: Optional[dict] = None,
        model: Optional[str] = None,
        tokens: Optional[int] = None
    ) -> Message:
        # Convert string enums to enum objects if needed
        if isinstance(role, str):
            role_map = {
                "user": MessageRole.USER,
                "bot": MessageRole.BOT, 
                "system": MessageRole.SYSTEM
            }
            role = role_map.get(role.lower(), MessageRole.USER)
        
        if isinstance(status, str):
            status_map = {
                "created": MessageStatus.CREATED,
                "streaming": MessageStatus.STREAMING,
                "done": MessageStatus.DONE,
                "failed": MessageStatus.FAILED,
                "cancelled": MessageStatus.CANCELLED
            }
            status = status_map.get(status.lower(), MessageStatus.CREATED)
        
        # Validate session exists
        session = session_repo.get_session_by_id(db, session_id)
        if not session:
            raise ValueError(f"Session {session_id} not found - cannot create message")
        
        message = Message(
            session_id=session_id,
            role=role,
            content=content,
            content_partial=content_partial or "",
            status=status,
            vector_refs=vector_refs,
            model=model,
            tokens=tokens,
            updated_at=datetime.utcnow()
        )
        
        db.add(message)
        db.commit()
        db.refresh(message)
        return message

    @staticmethod
    def update_partial_content(
        db: Session,
        message_id: str,
        partial_content: str,
        stream_version: Optional[int] = None
    ) -> bool:
        try:
            message = db.get(Message, message_id)
            if message:
                message.content_partial = partial_content
                message.updated_at = datetime.utcnow()
                if stream_version is not None:
                    message.stream_version = stream_version
                
                db.add(message)
                db.commit()
                return True
            return False
        except Exception:
            db.rollback()
            return False

    @staticmethod
    def finalize_message(
        db: Session,
        message_id: str,
        final_content: str,
        tokens: Optional[int] = None,
        vector_refs: Optional[dict] = None
    ) -> bool:
        try:
            message = db.get(Message, message_id)
            if message:
                message.content = final_content
                message.content_partial = final_content
                message.status = MessageStatus.DONE
                message.updated_at = datetime.utcnow()
                
                if tokens is not None:
                    message.tokens = tokens
                if vector_refs is not None:
                    message.vector_refs = vector_refs
                
                db.add(message)
                db.commit()
                return True
            return False
        except Exception:
            db.rollback()
            return False

    @staticmethod
    def list_history(db: Session, session_id: str, limit: int = 50, offset: int = 0) -> List[Message]:
        q = select(Message).where(
            Message.session_id == session_id
        ).order_by(
            Message.created_at.asc()
        ).offset(offset).limit(limit)
        
        return db.exec(q).all()

    @staticmethod
    def get_by_id(db: Session, message_id: str) -> Optional[Message]:
        return db.get(Message, message_id)

    @staticmethod
    def get_messages_for_user(db: Session, user_id: str, limit: int = 500) -> List[Message]:
        """
        Fetch messages belonging to sessions owned by user_id using proper SQLModel ORM.
        """
        # Use SQLModel select with join - much cleaner and type-safe
        stmt = (
            select(Message)
            .join(ChatSession, Message.session_id == ChatSession.id)
            .where(ChatSession.user_id == user_id)
            .order_by(Message.created_at.asc())
            .limit(limit)
        )
        
        return db.exec(stmt).all()

    @staticmethod
    def get_messages_for_session(db: Session, session_id: str, limit: int = 500):
        return db.exec(
            select(Message).where(Message.session_id == session_id).order_by(Message.created_at.asc()).limit(limit)
        ).all()
