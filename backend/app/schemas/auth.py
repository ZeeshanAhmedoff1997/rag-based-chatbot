from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class AnonymousResponse(BaseModel):
    session_id: str
    user_id: str


# New schemas for initialize and claim functionality
class InitializeRequest(BaseModel):
    user_id: Optional[str] = None


class UserOut(BaseModel):
    id: str
    is_anonymous: bool
    is_admin: bool
    created_at: datetime


class SessionOut(BaseModel):
    id: str
    user_id: str
    title: Optional[str]
    created_at: datetime
    updated_at: datetime


class MessageOut(BaseModel):
    id: str
    session_id: str
    role: str
    content: str
    created_at: datetime


class InitializeResponse(BaseModel):
    user: UserOut
    sessions: List[SessionOut]
    messages: List[MessageOut]


class ClaimRequest(BaseModel):
    anon_user_id: str  # id returned previously to front-end


class ClaimResponse(BaseModel):
    ok: bool
    reassign_count: int
