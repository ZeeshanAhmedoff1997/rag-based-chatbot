from sqlmodel import SQLModel, Field
from datetime import datetime
import uuid


class Company(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    name: str
    domain: str | None = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
