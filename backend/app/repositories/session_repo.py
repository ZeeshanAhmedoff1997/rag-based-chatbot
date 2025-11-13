# app/repositories/session_repo.py

from sqlmodel import Session, select
from app.models.session import Session as ChatSession
from datetime import datetime


def create_default_session(db: Session, user_id: str) -> ChatSession:
    s = ChatSession(user_id=user_id, title="Conversation 1")
    db.add(s)
    db.commit()
    db.refresh(s)
    return s


def get_sessions_for_user(db: Session, user_id: str):
    return db.exec(
        select(ChatSession).where(ChatSession.user_id == user_id).order_by(ChatSession.updated_at.desc())
    ).all()


def get_session_by_id(db: Session, session_id: str) -> ChatSession | None:
    # Use ORM get method instead of direct query for consistency with creation methods
    return db.get(ChatSession, session_id)


def create_session(db: Session, user_id: str, title: str = "New Conversation") -> ChatSession:
    session = ChatSession(user_id=user_id, title=title)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def update_session(db: Session, session_id: str, title: str) -> ChatSession | None:
    session = get_session_by_id(db, session_id)
    if not session:
        return None
    
    session.title = title
    session.updated_at = datetime.utcnow()
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def delete_session(db: Session, session_id: str) -> bool:
    session = get_session_by_id(db, session_id)
    if not session:
        return False
    
    db.delete(session)
    db.commit()
    return True


def reassign_sessions(db: Session, from_user_id: str, to_user_id: str) -> int:
    sessions = db.exec(select(ChatSession).where(ChatSession.user_id == from_user_id)).all()
    
    for session in sessions:
        session.user_id = to_user_id
        session.updated_at = datetime.utcnow()
        db.add(session)
    
    db.commit()
    return len(sessions)
