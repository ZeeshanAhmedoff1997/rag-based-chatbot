import asyncio
import logging
import time
from typing import Optional, AsyncContextManager
from contextlib import asynccontextmanager
import redis.asyncio as redis
from app.core.config import settings

logger = logging.getLogger(__name__)

class SessionLockService:
    
    def __init__(self):
        self._redis: Optional[redis.Redis] = None
    
    async def get_redis(self) -> redis.Redis:
        if self._redis is None:
            self._redis = redis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True,
                socket_connect_timeout=5,
                socket_timeout=5,
                retry_on_timeout=True,
                health_check_interval=30
            )
        return self._redis
    
    def _get_lock_key(self, session_id: str) -> str:
        return f"session:{session_id}:lock"
    
    def _get_cancel_key(self, session_id: str) -> str:
        return f"session:{session_id}:cancel"
    
    async def acquire_lock(
        self, 
        session_id: str, 
        timeout: int = 30, 
        retry_interval: float = 0.1
    ) -> bool:
        redis_client = await self.get_redis()
        lock_key = self._get_lock_key(session_id)
        
        start_time = time.time()
        while time.time() - start_time < timeout:
            try:
                # Try to acquire lock with expiration
                acquired = await redis_client.set(
                    lock_key, 
                    "locked", 
                    nx=True,  # Only set if not exists
                    ex=timeout  # Expire after timeout seconds
                )
                
                if acquired:
                    logger.debug(f"Acquired lock for session {session_id}")
                    return True
                
                # Lock not acquired, wait and retry
                await asyncio.sleep(retry_interval)
                
            except Exception as e:
                logger.error(f"Error acquiring lock for session {session_id}: {e}")
                return False
        
        logger.warning(f"Failed to acquire lock for session {session_id} after {timeout}s")
        return False
    
    async def release_lock(self, session_id: str) -> bool:
        try:
            redis_client = await self.get_redis()
            lock_key = self._get_lock_key(session_id)
            
            deleted = await redis_client.delete(lock_key)
            if deleted:
                logger.debug(f"Released lock for session {session_id}")
            return bool(deleted)
            
        except Exception as e:
            logger.error(f"Error releasing lock for session {session_id}: {e}")
            return False
    
    async def is_locked(self, session_id: str) -> bool:
        try:
            redis_client = await self.get_redis()
            lock_key = self._get_lock_key(session_id)
            
            exists = await redis_client.exists(lock_key)
            return bool(exists)
            
        except Exception as e:
            logger.error(f"Error checking lock for session {session_id}: {e}")
            return False
    
    async def set_cancellation_flag(self, session_id: str, message_id: str) -> bool:
        try:
            redis_client = await self.get_redis()
            cancel_key = self._get_cancel_key(session_id)
            
            # Set cancellation flag with 5 minute expiration
            await redis_client.set(cancel_key, message_id, ex=300)
            logger.info(f"Set cancellation flag for session {session_id}, message {message_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error setting cancellation flag: {e}")
            return False
    
    async def check_cancellation_flag(self, session_id: str, message_id: str) -> bool:
        try:
            redis_client = await self.get_redis()
            cancel_key = self._get_cancel_key(session_id)
            
            cancelled_message_id = await redis_client.get(cancel_key)
            return cancelled_message_id == message_id
            
        except Exception as e:
            logger.error(f"Error checking cancellation flag: {e}")
            return False
    
    async def clear_cancellation_flag(self, session_id: str) -> bool:
        try:
            redis_client = await self.get_redis()
            cancel_key = self._get_cancel_key(session_id)
            
            await redis_client.delete(cancel_key)
            logger.debug(f"Cleared cancellation flag for session {session_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error clearing cancellation flag: {e}")
            return False
    
    @asynccontextmanager
    async def session_lock(
        self, 
        session_id: str, 
        timeout: int = 30
    ) -> AsyncContextManager[bool]:
        acquired = await self.acquire_lock(session_id, timeout)
        try:
            yield acquired
        finally:
            if acquired:
                await self.release_lock(session_id)
    
    async def close(self):
        if self._redis:
            await self._redis.close()

# Global session lock service instance
_session_lock_service: Optional[SessionLockService] = None

def get_session_lock_service() -> SessionLockService:
    global _session_lock_service
    if _session_lock_service is None:
        _session_lock_service = SessionLockService()
    return _session_lock_service
