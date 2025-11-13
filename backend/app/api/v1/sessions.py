from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session
from app.db.session import get_session
from app.models.session import Session as ChatSession
from app.repositories.session_repo import (
    create_default_session, 
    get_sessions_for_user, 
    create_session as create_session_repo, 
    get_session_by_id,
    update_session as update_session_repo,
    delete_session as delete_session_repo
)
from app.repositories.user_repo import get_user, create_anonymous_user
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

router = APIRouter(prefix="/sessions", tags=["sessions"])


class CreateSessionRequest(BaseModel):
    user_id: Optional[str] = None
    title: str = "New Conversation"


class UpdateSessionRequest(BaseModel):
    title: str


@router.post("/")
def create_session(payload: CreateSessionRequest, db: Session = Depends(get_session)):

    user = get_user(db, payload.user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User {payload.user_id} not found"
        )
    user_id = payload.user_id
    
    new_session = create_session_repo(db, user_id, payload.title)
    
    return {
        "id": new_session.id,
        "session_id": new_session.id,  # For backward compatibility
        "title": new_session.title,
        "created_at": new_session.created_at.isoformat(),
        "updated_at": new_session.updated_at.isoformat(),
        "user_id": new_session.user_id
    }


@router.get("/{user_id}")
def list_sessions(user_id: str, db: Session = Depends(get_session)):
    # Verify user exists using repository
    user = get_user(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User {user_id} not found"
        )
    
    # Get sessions using repository
    sessions = get_sessions_for_user(db, user_id)
    
    # Return sessions with consistent format
    return [
        {
            "id": session.id,
            "title": session.title,
            "created_at": session.created_at.isoformat(),
            "updated_at": session.updated_at.isoformat(),
            "user_id": session.user_id
        }
        for session in sessions
    ]


@router.put("/{session_id}")
def update_session(session_id: str, payload: UpdateSessionRequest, db: Session = Depends(get_session)):
    # Update session using repository
    updated_session = update_session_repo(db, session_id, payload.title)
    if not updated_session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Session {session_id} not found"
        )
    
    return {
        "id": updated_session.id,
        "title": updated_session.title,
        "created_at": updated_session.created_at.isoformat(),
        "updated_at": updated_session.updated_at.isoformat(),
        "user_id": updated_session.user_id
    }


@router.delete("/{session_id}")
def delete_session(session_id: str, db: Session = Depends(get_session)):
    # Delete session using repository
    deleted = delete_session_repo(db, session_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Session {session_id} not found"
        )
    
    return {"message": f"Session {session_id} deleted successfully"}
