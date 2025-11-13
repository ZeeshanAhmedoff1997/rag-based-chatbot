"""add_updated_at_to_users

Revision ID: 5036799588c6
Revises: ed515748e66b
Create Date: 2025-11-11 19:55:36.954067

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5036799588c6'
down_revision: Union[str, Sequence[str], None] = 'ed515748e66b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Add missing updated_at column to users table
    op.add_column('users', sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()))


def downgrade() -> None:
    """Downgrade schema."""
    # Remove updated_at column
    op.drop_column('users', 'updated_at')
