#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import sys
import subprocess
import logging
from pathlib import Path
import argparse

# Add the backend directory to Python path
backend_dir = Path(__file__).parent.parent
sys.path.insert(0, str(backend_dir))

from app.core.config import settings
from app.db.seed import create_admin_user_only

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

def run_command(command: list, description: str) -> bool:
    try:
        logger.info(f"[RUNNING] {description}...")
        result = subprocess.run(
            command, 
            cwd=backend_dir,
            capture_output=True, 
            text=True, 
            check=True
        )
        logger.info(f"[SUCCESS] {description} completed successfully")
        return True
    except subprocess.CalledProcessError as e:
        logger.error(f"[ERROR] {description} failed:")
        logger.error(f"   Command: {' '.join(command)}")
        logger.error(f"   Exit code: {e.returncode}")
        logger.error(f"   Output: {e.stdout}")
        logger.error(f"   Error: {e.stderr}")
        return False

def check_database_connection() -> bool:
    try:
        from app.db.session import get_session
        from sqlalchemy import text
        db = next(get_session())
        # Try a simple query
        db.exec(text("SELECT 1"))
        logger.info("[SUCCESS] Database connection successful")
        return True
    except Exception as e:
        logger.error(f"[ERROR] Database connection failed: {e}")
        return False

def run_migrations() -> bool:
    return run_command(
        ["poetry", "run", "alembic", "upgrade", "head"],
        "Running database migrations"
    )

def create_admin_user() -> bool:
    try:
        logger.info("[RUNNING] Creating admin user...")
        admin_user = create_admin_user_only()
        logger.info(f"[SUCCESS] Admin user created: {admin_user.username}")
        return True
    except Exception as e:
        logger.error(f"[ERROR] Admin user creation failed: {e}")
        return False

def verify_system_health() -> bool:
    try:
        logger.info("[RUNNING] Verifying system health...")
        
        # Test LangChain components
        from app.utils.embeddings import get_embedding_service
        from app.utils.llm import get_llm_service
        from app.services.ingest_service import get_ingest_service
        
        embedding_service = get_embedding_service()
        llm_service = get_llm_service()
        ingest_service = get_ingest_service()
        
        logger.info("[SUCCESS] LangChain components initialized successfully")
        
        # Test database models
        from app.models.user import User
        from app.models.document import Document
        from app.models.message import Message
        
        logger.info("[SUCCESS] Database models loaded successfully")
        
        # Test configuration
        required_settings = ['DATABASE_URL', 'SECRET_KEY', 'OPENAI_API_KEY']
        missing_settings = []
        
        for setting in required_settings:
            if not getattr(settings, setting, None):
                missing_settings.append(setting)
        
        if missing_settings:
            logger.warning(f"[WARNING] Missing configuration: {', '.join(missing_settings)}")
        else:
            logger.info("[SUCCESS] Configuration complete")
        
        return True
        
    except Exception as e:
        logger.error(f"[ERROR] System health check failed: {e}")
        return False

def main():
    parser = argparse.ArgumentParser(description='Setup the RAG backend project')
    parser.add_argument(
        '--with-test-users',
        action='store_true',
        help='Create test users in addition to admin user'
    )
    parser.add_argument(
        '--skip-migrations',
        action='store_true',
        help='Skip database migrations'
    )
    
    args = parser.parse_args()
    
    print("🚀 RAG BACKEND PROJECT SETUP")
    print("=" * 50)
    
    success_count = 0
    total_steps = 5
    
    # Step 1: Check database connection
    print("\n📋 Step 1/5: Checking database connection...")
    if check_database_connection():
        success_count += 1
    else:
        print("💡 Make sure PostgreSQL is running and DATABASE_URL is configured")
        return 1
    
    # Step 2: Run migrations
    if not args.skip_migrations:
        print("\n📋 Step 2/5: Running database migrations...")
        if run_migrations():
            success_count += 1
        else:
            print("💡 Try running: poetry run alembic upgrade head")
            return 1
    else:
        print("\n📋 Step 2/5: Skipping database migrations...")
        success_count += 1
    
    # Step 3: Create admin user
    print("\n📋 Step 3/5: Creating admin user...")
    if create_admin_user():
        success_count += 1
    else:
        print("💡 Admin user might already exist or there's a database issue")
    
    # Step 4: Verify system health
    print("\n📋 Step 4/5: Verifying system health...")
    if verify_system_health():
        success_count += 1
    else:
        print("💡 Some components may not be properly configured")
    
    # Step 5: Create test users (optional)
    print("\n📋 Step 5/5: Setting up additional data...")
    if args.with_test_users:
        if run_command(
            ["python", "scripts/seed_db.py", "--test-users"],
            "Creating test users"
        ):
            success_count += 1
    else:
        print("   Skipping test users (use --with-test-users to create them)")
        success_count += 1
    
    # Summary
    print("\n" + "=" * 50)
    print("🎉 PROJECT SETUP COMPLETED!")
    print("=" * 50)
    print(f"✅ Successful steps: {success_count}/{total_steps}")
    
    if success_count == total_steps:
        print("\n🚀 Your RAG backend is ready!")
        print("\n📋 Next steps:")
        print("1. Start the server: poetry run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000")
        print("2. Access Swagger UI: http://localhost:8000/docs")
        print("3. Login with: username=admin, password=admin")
        print("\n🔧 Admin Features Available:")
        print("   • Document ingestion (S3 + LangChain)")
        print("   • Chat with RAG pipeline")
        print("   • Document management")
        print("   • System monitoring")
        
        return 0
    else:
        print(f"\n⚠️  Setup completed with {total_steps - success_count} issues")
        print("Please review the errors above and fix any configuration issues")
        return 1

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)
