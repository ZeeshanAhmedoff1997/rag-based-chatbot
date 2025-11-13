"""transform_tables_to_match_models

Revision ID: ed515748e66b
Revises: ab5127babbe9
Create Date: 2025-11-11 19:53:17.008775

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'ed515748e66b'
down_revision: Union[str, Sequence[str], None] = 'ab5127babbe9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Rename user table to users
    op.rename_table('user', 'users')
    
    # Transform session table to sessions
    # First, create the new sessions table with correct structure
    op.create_table('sessions',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('user_id', sa.String(), nullable=False),
        sa.Column('title', sa.String(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_sessions_id'), 'sessions', ['id'], unique=False)
    op.create_index(op.f('ix_sessions_user_id'), 'sessions', ['user_id'], unique=False)
    op.create_foreign_key(None, 'sessions', 'users', ['user_id'], ['id'])
    
    # Migrate data from session to sessions
    op.execute("""
        INSERT INTO sessions (id, user_id, title, created_at, updated_at)
        SELECT id, user_id, 'Conversation 1', created_at, last_activity
        FROM session
        WHERE user_id IS NOT NULL
    """)
    
    # Update foreign key in message table
    op.drop_constraint('message_session_id_fkey', 'message', type_='foreignkey')
    op.create_foreign_key(None, 'message', 'sessions', ['session_id'], ['id'])
    
    # Drop old session table
    op.drop_index('ix_session_session_token', table_name='session')
    op.drop_table('session')


def downgrade() -> None:
    """Downgrade schema."""
    # Recreate session table
    op.create_table('session',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('user_id', sa.String(), nullable=True),
        sa.Column('company_id', sa.String(), nullable=True),
        sa.Column('session_token', sa.String(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('last_activity', sa.DateTime(), nullable=False),
        sa.Column('status', sa.String(), nullable=False),
        sa.Column('session_metadata', sa.JSON(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_session_session_token', 'session', ['session_token'], unique=True)
    
    # Migrate data back
    op.execute("""
        INSERT INTO session (id, user_id, session_token, created_at, last_activity, status)
        SELECT id, user_id, id, created_at, updated_at, 'active'
        FROM sessions
    """)
    
    # Update foreign keys
    op.drop_constraint(None, 'message', type_='foreignkey')
    op.create_foreign_key('message_session_id_fkey', 'message', 'session', ['session_id'], ['id'])
    
    # Drop sessions table
    op.drop_index('ix_sessions_user_id', table_name='sessions')
    op.drop_index('ix_sessions_id', table_name='sessions')
    op.drop_table('sessions')
    
    # Rename users back to user
    op.rename_table('users', 'user')
