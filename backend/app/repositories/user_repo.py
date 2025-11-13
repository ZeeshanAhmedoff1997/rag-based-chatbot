# app/repositories/user_repo.py

from sqlmodel import Session, select
from app.models.user import User
from datetime import datetime


def get_user(db: Session, user_id: str) -> User | None:
    # Use ORM get method instead of direct query for consistency with creation methods
    return db.get(User, user_id)


def create_anonymous_user(db: Session) -> User:
    user = User(is_anonymous=True)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def delete_user(db: Session, user_id: str):
    user = get_user(db, user_id)
    if user:
        db.delete(user)
        db.commit()