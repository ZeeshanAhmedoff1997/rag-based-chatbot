from sqlmodel import SQLModel, Field, Relationship
from datetime import datetime
from typing import Optional
from enum import Enum
import uuid


def uuid4_str() -> str:
    return str(uuid.uuid4())


class UserRole(str, Enum):
    USER = "user"
    ADMIN = "admin"


class User(SQLModel, table=True):
    __tablename__ = "users"
    
    id: str = Field(default_factory=uuid4_str, primary_key=True, index=True)
    username: Optional[str] = Field(default=None, unique=True, index=True)
    email: Optional[str] = Field(default=None, unique=True, index=True)
    hashed_password: Optional[str] = None
    role: UserRole = Field(default=UserRole.USER, description="User role (user or admin)")
    is_anonymous: bool = Field(default=True, nullable=False)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow, nullable=False)
    updated_at: datetime = Field(default_factory=datetime.utcnow, nullable=False)
    last_login: Optional[datetime] = None
    
    def is_admin(self) -> bool:
        return self.role == UserRole.ADMIN
    
    def can_access_admin(self) -> bool:
        return self.is_admin() and self.is_active
