#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import sys
import argparse
import logging
from pathlib import Path

# Add the backend directory to Python path
backend_dir = Path(__file__).parent.parent
sys.path.insert(0, str(backend_dir))

from app.db.seed import seed_database, create_admin_user_only
from app.core.config import settings

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

def main():
    parser = argparse.ArgumentParser(description='Seed the database with initial data')
    parser.add_argument(
        '--test-users', 
        action='store_true', 
        help='Create test users in addition to admin user'
    )
    parser.add_argument(
        '--admin-only', 
        action='store_true', 
        help='Create only the admin user (default behavior)'
    )
    parser.add_argument(
        '--username', 
        default='admin', 
        help='Admin username (default: admin)'
    )
    parser.add_argument(
        '--password', 
        default='admin', 
        help='Admin password (default: admin)'
    )
    parser.add_argument(
        '--force', 
        action='store_true', 
        help='Force recreation of users (not implemented yet)'
    )
    
    args = parser.parse_args()
    
    try:
        logger.info("[START] Starting database seeding process...")
        db_url_display = settings.DATABASE_URL.split('@')[1] if '@' in settings.DATABASE_URL else 'configured'
        logger.info(f"Database URL: {db_url_display}")
        
        if args.admin_only or (not args.test_users):
            # Create admin user only
            logger.info("Creating admin user only...")
            admin_user = create_admin_user_only(args.username, args.password)
            
            print("\n" + "="*50)
            print("[SUCCESS] ADMIN USER CREATED SUCCESSFULLY!")
            print("="*50)
            print(f"Username: {admin_user.username}")
            print(f"Email: {admin_user.email}")
            print(f"Role: {admin_user.role}")
            print(f"ID: {admin_user.id}")
            print(f"Active: {admin_user.is_active}")
            print("="*50)
            print("\n[INFO] You can now login to the admin panel with these credentials:")
            print(f"   Username: {admin_user.username}")
            print(f"   Password: {args.password}")
            print("\n[LINK] Access the API documentation at: http://localhost:8000/docs")
            
        else:
            # Full seeding with test users
            logger.info("Creating admin user and test users...")
            results = seed_database(create_test_users=True)
            
            print("\n" + "="*50)
            print("[SUCCESS] DATABASE SEEDING COMPLETED!")
            print("="*50)
            print(f"Status: {results['status']}")
            
            if results['admin_user']:
                admin = results['admin_user']
                print(f"\n[ADMIN] Admin User:")
                print(f"   Username: {admin['username']}")
                print(f"   Email: {admin['email']}")
                print(f"   Role: {admin['role']}")
                print(f"   ID: {admin['id']}")
            
            if results['test_users']:
                print(f"\n[USERS] Test Users ({len(results['test_users'])}):")
                for user in results['test_users']:
                    print(f"   - {user['username']} ({user['email']}) - {user['role']}")
            
            if results['errors']:
                print(f"\n[ERROR] Errors ({len(results['errors'])}):")
                for error in results['errors']:
                    print(f"   - {error}")
            
            print("="*50)
            print("\n[INFO] Login credentials:")
            if results['admin_user']:
                print(f"   Admin: {results['admin_user']['username']} / {args.password}")
            if results['test_users']:
                print("   Test users: testuser1 / testpass123, testuser2 / testpass123")
            
            print("\n[LINK] Access the API documentation at: http://localhost:8000/docs")
        
        logger.info("[SUCCESS] Seeding process completed successfully!")
        return 0
        
    except Exception as e:
        logger.error(f"[ERROR] Seeding failed: {e}")
        print(f"\n[ERROR]: {e}")
        print("\nPlease check:")
        print("1. Database is running and accessible")
        print("2. Database migrations have been applied (alembic upgrade head)")
        print("3. Environment variables are properly configured")
        return 1

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)