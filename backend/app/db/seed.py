import logging
from typing import Optional
from sqlmodel import Session, select
from app.models.user import User, UserRole
from app.core.security import hash_password
from app.core.config import settings
from app.db.session import get_session

logger = logging.getLogger(__name__)

class DatabaseSeeder:
    
    def __init__(self, db: Session):
        self.db = db
    
    def create_admin_user(
        self, 
        username: str = "admin", 
        password: str = "admin", 
        email: Optional[str] = None
    ) -> User:
        try:
            # Check if admin user already exists
            existing_admin = self.db.exec(
                select(User).where(User.username == username)
            ).first()
            
            if existing_admin:
                logger.info(f"Admin user '{username}' already exists")
                return existing_admin
            
            # Check if any admin exists
            any_admin = self.db.exec(
                select(User).where(User.role == UserRole.ADMIN)
            ).first()
            
            if any_admin:
                logger.info("Admin user already exists with different username")
                return any_admin
            
            # Create new admin user
            logger.info(f"Creating admin user: {username}")
            
            admin_user = User(
                username=username,
                email=email or f"{username}@company.com",
                hashed_password=hash_password(password),
                role=UserRole.ADMIN,
                is_anonymous=False,
                is_active=True
            )
            
            self.db.add(admin_user)
            self.db.commit()
            self.db.refresh(admin_user)
            
            logger.info(f"✅ Admin user created successfully: {username}")
            logger.info(f"   ID: {admin_user.id}")
            logger.info(f"   Email: {admin_user.email}")
            logger.info(f"   Role: {admin_user.role}")
            
            return admin_user
            
        except Exception as e:
            logger.error(f"Failed to create admin user: {e}")
            self.db.rollback()
            raise ValueError(f"Admin user creation failed: {e}")
    
    def create_test_users(self) -> list[User]:
        test_users_data = [
            {
                "username": "testuser1",
                "email": "testuser1@company.com",
                "password": "testpass123",
                "role": UserRole.USER
            },
            {
                "username": "testuser2", 
                "email": "testuser2@company.com",
                "password": "testpass123",
                "role": UserRole.USER
            }
        ]
        
        created_users = []
        
        for user_data in test_users_data:
            try:
                # Check if user exists
                existing_user = self.db.exec(
                    select(User).where(User.username == user_data["username"])
                ).first()
                
                if existing_user:
                    logger.info(f"Test user '{user_data['username']}' already exists")
                    created_users.append(existing_user)
                    continue
                
                # Create test user
                test_user = User(
                    username=user_data["username"],
                    email=user_data["email"],
                    hashed_password=hash_password(user_data["password"]),
                    role=user_data["role"],
                    is_anonymous=False,
                    is_active=True
                )
                
                self.db.add(test_user)
                self.db.commit()
                self.db.refresh(test_user)
                
                created_users.append(test_user)
                logger.info(f"✅ Test user created: {user_data['username']}")
                
            except Exception as e:
                logger.error(f"Failed to create test user {user_data['username']}: {e}")
                self.db.rollback()
                continue
        
        return created_users
    
    def seed_initial_data(self, create_test_users: bool = False) -> dict:
        results = {
            "admin_user": None,
            "test_users": [],
            "status": "success",
            "errors": []
        }
        
        try:
            logger.info("🌱 Starting database seeding...")
            
            # Create admin user
            try:
                admin_user = self.create_admin_user()
                results["admin_user"] = {
                    "id": admin_user.id,
                    "username": admin_user.username,
                    "email": admin_user.email,
                    "role": admin_user.role
                }
            except Exception as e:
                results["errors"].append(f"Admin user creation failed: {e}")
            
            # Create test users if requested
            if create_test_users:
                try:
                    test_users = self.create_test_users()
                    results["test_users"] = [
                        {
                            "id": user.id,
                            "username": user.username,
                            "email": user.email,
                            "role": user.role
                        }
                        for user in test_users
                    ]
                except Exception as e:
                    results["errors"].append(f"Test users creation failed: {e}")
            
            if results["errors"]:
                results["status"] = "partial_success"
            
            logger.info("🎉 Database seeding completed!")
            return results
            
        except Exception as e:
            logger.error(f"Database seeding failed: {e}")
            results["status"] = "failed"
            results["errors"].append(str(e))
            return results

def seed_database(create_test_users: bool = False) -> dict:
    db = next(get_session())
    seeder = DatabaseSeeder(db)
    return seeder.seed_initial_data(create_test_users)

def create_admin_user_only(username: str = "admin", password: str = "admin") -> User:
    db = next(get_session())
    seeder = DatabaseSeeder(db)
    return seeder.create_admin_user(username, password)
