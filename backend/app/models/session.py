from sqlmodel import SQLModel, Field, Relationship, Column
from sqlalchemy import JSON
from datetime import datetime
from typing import Optional
import uuid


def uuid4_str() -> str:
    return str(uuid.uuid4())


class Session(SQLModel, table=True):
    __tablename__ = "sessions"
    
    id: str = Field(default_factory=uuid4_str, primary_key=True, index=True)
    user_id: str = Field(foreign_key="users.id", index=True, nullable=False)
    title: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow, nullable=False)
    updated_at: datetime = Field(default_factory=datetime.utcnow, nullable=False)
