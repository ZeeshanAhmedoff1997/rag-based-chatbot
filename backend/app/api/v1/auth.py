import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.db.session import get_session
from app.services.auth_service import AuthService
from app.schemas.auth import (
    RegisterRequest, LoginRequest, TokenResponse, AnonymousResponse,
    InitializeRequest, InitializeResponse, ClaimRequest, ClaimResponse,
    UserOut, SessionOut, MessageOut
)
from app.api.dep import get_current_user, get_current_user_optional
from app.models.user import User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_session)):
    user = AuthService.register(db, payload.email, payload.password)
    tokens = AuthService.login(db, payload.email, payload.password)
    return tokens


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_session)):
    tokens = AuthService.login(db, payload.email, payload.password)
    if not tokens:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return tokens


@router.post("/anonymous", response_model=AnonymousResponse)
def create_anonymous(db: Session = Depends(get_session)):
    session = AuthService.create_anonymous(db)
    return {"session_id": session.id, "user_id": session.user_id}


def _convert_to_response_format(user, sessions, messages) -> InitializeResponse:
    """
    Helper function to convert user data to InitializeResponse format.
    Follows DRY principle and proper ORM usage.
    """
    # Convert sessions using proper ORM model validation
    sessions_out = [
        SessionOut(
            id=s.id,
            user_id=s.user_id,
            title=s.title or "Untitled Session",
            created_at=s.created_at,
            updated_at=s.updated_at
        )
        for s in sessions
    ]

    # Convert messages using proper ORM model validation
    messages_out = []
    for m in messages:
        if isinstance(m, dict):
            messages_out.append(MessageOut(**m))
        else:
            messages_out.append(MessageOut(
                id=m.id,
                session_id=m.session_id,
                role=str(m.role),
                content=m.content or m.get_display_content(),
                created_at=m.created_at
            ))

    return InitializeResponse(
        user=UserOut(
            id=user.id, 
            is_anonymous=user.is_anonymous,
            is_admin=user.is_admin(),
            created_at=user.created_at
        ),
        sessions=sessions_out,
        messages=messages_out
    )


def _handle_authenticated_user(
    current_user: User, 
    payload: InitializeRequest, 
    db: Session
) -> InitializeResponse:
    """
    Handle initialization for authenticated users using comprehensive session management.
    Covers all scenarios: admin cleanup, session merging, and idempotency.
    """
    try:
        logger.info(f"Handling authenticated user {current_user.id} with anonymous_id: {payload.user_id}")
        
        # Use the new comprehensive service method
        result = AuthService.handle_authenticated_initialization(
            db, current_user, payload.user_id
        )
        
        return _convert_to_response_format(
            result["user"], 
            result["sessions"], 
            result["messages"]
        )
        
    except Exception as e:
        logger.error(f"Error handling authenticated user {current_user.id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to initialize authenticated user"
        )


def _handle_anonymous_user(payload: InitializeRequest, db: Session) -> InitializeResponse:
    """
    Handle initialization for anonymous users.
    Uses proper ORM patterns and error handling.
    """
    try:
        logger.info(f"Anonymous user initializing with user_id: {payload.user_id}")
        
        # Use AuthService for proper ORM handling
        result = AuthService.initialize_user(db, payload.user_id)
        return _convert_to_response_format(
            result["user"], 
            result["sessions"], 
            result["messages"]
        )
        
    except Exception as e:
        logger.error(f"Error initializing anonymous user: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to initialize anonymous user"
        )


@router.post("/anonymous/initialize", response_model=InitializeResponse)
def anonymous_initialize(
    payload: InitializeRequest, 
    db: Session = Depends(get_session),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Initialize user session - handles both authenticated and anonymous users.
    
    Guards:
    - If user is authenticated: return their data (claim anonymous sessions if provided)
    - If user is admin: delete anonymous user instead of claiming
    - If no authentication: proceed with anonymous initialization
    
    Uses proper ORM patterns and error handling.
    """
    try:
        if current_user:
            return _handle_authenticated_user(current_user, payload, db)
        else:
            return _handle_anonymous_user(payload, db)
            
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except Exception as e:
        logger.error(f"Unexpected error in anonymous_initialize: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred during initialization"
        )


@router.get("/me", response_model=InitializeResponse)
def get_current_user_data(
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    """
    Get current authenticated user's data including sessions and messages.
    Uses proper ORM patterns and DRY principle.
    """
    try:
        logger.info(f"Getting data for authenticated user {current_user.id}")
        
        # Use AuthService for proper ORM handling
        result = AuthService.get_user_data(db, current_user.id)
        
        # Use shared helper function for consistent response format
        return _convert_to_response_format(
            result["user"], 
            result["sessions"], 
            result["messages"]
        )
        
    except Exception as e:
        logger.error(f"Error getting current user data for {current_user.id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get user data"
        )


@router.post("/claim", response_model=ClaimResponse)
def claim_anonymous(
    payload: ClaimRequest, 
    db: Session = Depends(get_session), 
    current_user: User = Depends(get_current_user)
):
    """
    Claim the anonymous user identified by payload.anon_user_id and assign sessions to current_user.
    """
    target_user_id = current_user.id

    # basic validation
    anon = db.exec(select(User).where(User.id == payload.anon_user_id)).first()
    if not anon:
        raise HTTPException(status_code=404, detail="Anonymous user not found")

    if not anon.is_anonymous:
        raise HTTPException(status_code=400, detail="Provided id is not an anonymous user")

    # run transactional reassign + delete
    try:
        # begin transaction
        reassigned = AuthService.claim_anonymous_user(db, payload.anon_user_id, target_user_id)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Claim failed: {exc}")

    return ClaimResponse(ok=True, reassign_count=reassigned)
