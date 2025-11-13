from datetime import timedelta, datetime
from sqlmodel import Session, select
from app.models.user import User
from app.models.session import Session as ChatSession
from app.models.message import Message
from app.core.security import hash_password, verify_password, create_access_token, create_refresh_token
from app.core.config import settings
from app.repositories import user_repo, session_repo
from app.repositories.message_repo import MessageRepo
from typing import Dict, Any, Optional, List
import uuid
import logging

logger = logging.getLogger(__name__)


class AuthService:
    @staticmethod
    def register(db: Session, email: str, password: str) -> User:
        hashed = hash_password(password)
        user = User(email=email, hashed_password=hashed, is_anonymous=False)
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def login(db: Session, email: str, password: str):
        user = db.query(User).filter(User.email == email).first()
        if not user or not verify_password(password, user.hashed_password):
            return None
        access = create_access_token(user.id, timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
        refresh = create_refresh_token(user.id)
        return {"access_token": access, "refresh_token": refresh, "token_type": "bearer"}

    @staticmethod
    def create_anonymous(db: Session):
        anon_user = User(is_anonymous=True)
        db.add(anon_user)
        db.commit()
        db.refresh(anon_user)
        chat_session = ChatSession(user_id=anon_user.id, title="New Session")
        db.add(chat_session)
        db.commit()
        db.refresh(chat_session)
        return chat_session

    @staticmethod
    def initialize_user(db: Session, user_id: str | None) -> Dict[str, Any]:
        """
        If user_id provided and exists -> return user, sessions, messages.
        Otherwise create an anonymous user + default session and return them.
        """
        if user_id:
            user = user_repo.get_user(db, user_id)
            if user:
                sessions = session_repo.get_sessions_for_user(db, user.id)
                messages = MessageRepo.get_messages_for_user(db, user.id)
                return {"user": user, "sessions": sessions, "messages": messages}

        # create new anonymous user and default session
        anon = user_repo.create_anonymous_user(db)
        session = session_repo.create_default_session(db, anon.id)
        return {"user": anon, "sessions": [session], "messages": []}

    @staticmethod
    def claim_anonymous_user(db: Session, anon_user_id: str, target_user_id: str) -> int:
        """
        Atomically reassign sessions owned by anon_user_id -> target_user_id and then delete anon user.
        Returns number of sessions reassigned.
        """
        # must be executed inside a DB transaction at call site
        reassigned = session_repo.reassign_sessions(db, anon_user_id, target_user_id)
        # after sessions are reassigned, only delete the anonymous user (not their sessions/messages)
        # since they now belong to the target user
        user_repo.delete_user(db, anon_user_id)
        return reassigned

    @staticmethod
    def delete_anonymous_user(db: Session, user_id: str) -> bool:
        """
        Delete an anonymous user and all their sessions/messages.
        """
        user = user_repo.get_user(db, user_id)
        if user and user.is_anonymous:
            # Delete all sessions (which should cascade delete messages)
            sessions = session_repo.get_sessions_for_user(db, user_id)
            for session in sessions:
                session_repo.delete_session(db, session.id)
            
            # Delete the user
            user_repo.delete_user(db, user_id)
            return True
        return False

    @staticmethod
    def get_user_data(db: Session, user_id: str) -> Dict[str, Any]:
        """
        Get user data including sessions and messages.
        """
        user = user_repo.get_user(db, user_id)
        if not user:
            raise ValueError(f"User {user_id} not found")
        
        sessions = session_repo.get_sessions_for_user(db, user.id)
        messages = MessageRepo.get_messages_for_user(db, user.id)
        return {"user": user, "sessions": sessions, "messages": messages}

    @staticmethod
    def handle_authenticated_initialization(
        db: Session, 
        authenticated_user: User, 
        anonymous_user_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Handle initialization for authenticated users with comprehensive session management.
        
        Scenarios:
        1. No anonymous_user_id: Return authenticated user's existing data
        2. Anonymous_user_id provided + Admin user: Delete anonymous user, return admin data
        3. Anonymous_user_id provided + Regular user: Merge sessions, return merged data
        
        Includes idempotency protection to prevent duplicate operations.
        """
        logger.info(f"Handling authenticated initialization for user {authenticated_user.id}, anonymous_id: {anonymous_user_id}")
        
        try:
            # Scenario 1: No anonymous user to handle
            if not anonymous_user_id:
                logger.info(f"No anonymous user provided, returning existing data for {authenticated_user.id}")
                return AuthService.get_user_data(db, authenticated_user.id)
            
            # Validate anonymous user exists and is actually anonymous
            anonymous_user = db.exec(select(User).where(User.id == anonymous_user_id)).first()
            if not anonymous_user:
                logger.warning(f"Anonymous user {anonymous_user_id} not found")
            
            if not anonymous_user.is_anonymous:
                logger.warning(f"User {anonymous_user_id} is not anonymous, returning authenticated user data")
                return AuthService.get_user_data(db, authenticated_user.id)
            
            # Scenario 2: Admin user - delete anonymous user
            if authenticated_user.is_admin():
                logger.info(f"Admin user {authenticated_user.id} - deleting anonymous user {anonymous_user_id}")
                AuthService._delete_anonymous_user_completely(db, anonymous_user_id)
                return AuthService.get_user_data(db, authenticated_user.id)
            
            # Scenario 3: Regular user - merge sessions with idempotency check
            logger.info(f"Regular user {authenticated_user.id} - merging sessions from anonymous user {anonymous_user_id}")
            merged_data = AuthService._merge_anonymous_sessions_with_idempotency(
                db, authenticated_user, anonymous_user_id
            )
            return merged_data
            
        except Exception as e:
            logger.error(f"Error in authenticated initialization: {e}")
            # Fallback: return authenticated user's existing data
            return AuthService.get_user_data(db, authenticated_user.id)

    @staticmethod
    def _merge_anonymous_sessions_with_idempotency(
        db: Session, 
        authenticated_user: User, 
        anonymous_user_id: str
    ) -> Dict[str, Any]:
        """
        Merge anonymous user sessions with authenticated user sessions.
        Includes idempotency protection by checking if sessions were already merged.
        """
        # Get anonymous user's sessions
        anonymous_sessions = session_repo.get_sessions_for_user(db, anonymous_user_id)
        
        if not anonymous_sessions:
            logger.info(f"No sessions to merge from anonymous user {anonymous_user_id}")
            AuthService._delete_anonymous_user_completely(db, anonymous_user_id)
            return AuthService.get_user_data(db, authenticated_user.id)
        
        # Check for idempotency: if any anonymous session already belongs to authenticated user,
        # it means we've already processed this merge
        for session in anonymous_sessions:
            if session.user_id == authenticated_user.id:
                logger.info(f"Sessions already merged for user {authenticated_user.id}, skipping merge")
                AuthService._delete_anonymous_user_completely(db, anonymous_user_id)
                return AuthService.get_user_data(db, authenticated_user.id)
        
        # Perform the merge
        logger.info(f"Merging {len(anonymous_sessions)} sessions from {anonymous_user_id} to {authenticated_user.id}")
        
        # Update session ownership - messages automatically belong to new user through session relationship
        merged_count = 0
        for session in anonymous_sessions:
            session.user_id = authenticated_user.id
            session.updated_at = datetime.utcnow()
            db.add(session)
            merged_count += 1
        
        # Delete the anonymous user
        AuthService._delete_anonymous_user_completely(db, anonymous_user_id)
        
        # Commit all changes
        db.commit()
        
        logger.info(f"Successfully merged {merged_count} sessions and deleted anonymous user {anonymous_user_id}")
        
        # Return updated user data
        return AuthService.get_user_data(db, authenticated_user.id)

    @staticmethod
    def _delete_anonymous_user_completely(db: Session, user_id: str) -> bool:
        """
        Completely delete an anonymous user and all associated data.
        Only deletes sessions that still belong to this user (haven't been reassigned).
        """
        try:
            user = db.exec(select(User).where(User.id == user_id)).first()
            if not user or not user.is_anonymous:
                logger.warning(f"User {user_id} not found or not anonymous")
                return False
            
            # Only delete sessions that still belong to this user (haven't been reassigned)
            sessions = db.exec(select(ChatSession).where(ChatSession.user_id == user_id)).all()
            
            # Delete all messages for these sessions first (to avoid foreign key constraints)
            for session in sessions:
                messages = db.exec(select(Message).where(Message.session_id == session.id)).all()
                for message in messages:
                    db.delete(message)
            
            # Delete the sessions that still belong to this user
            for session in sessions:
                db.delete(session)
            
            # Delete the user
            db.delete(user)
            db.commit()
            
            logger.info(f"Successfully deleted anonymous user {user_id} and {len(sessions)} associated sessions")
            return True
            
        except Exception as e:
            logger.error(f"Error deleting anonymous user {user_id}: {e}")
            db.rollback()
            return False
