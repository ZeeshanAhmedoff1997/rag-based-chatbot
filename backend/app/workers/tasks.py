import logging
import asyncio
from typing import Dict, Any, List, Optional
from pathlib import Path
from celery import Celery
from sqlmodel import Session, create_engine

from app.core.config import settings
from app.services.ingest_service import get_ingest_service
from app.db.session import get_session

logger = logging.getLogger(__name__)

# Create Celery app
celery_app = Celery(
    "rag_backend",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["app.workers.tasks"]
)

# Celery configuration
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=30 * 60,  # 30 minutes
    task_soft_time_limit=25 * 60,  # 25 minutes
    worker_prefetch_multiplier=1,
    worker_max_tasks_per_child=1000,
)

def get_db_session():
    engine = create_engine(settings.DATABASE_URL, echo=False)
    with Session(engine) as session:
        return session

@celery_app.task(bind=True, name="ingest_file_async")
def ingest_file_task(
    self,
    file_path: str,
    metadata: Optional[Dict[str, Any]] = None,
    chunking_strategy: str = "smart",
    company_id: Optional[str] = None
) -> Dict[str, Any]:
    logger.info(f"Starting async file ingestion task: {file_path}")
    
    try:
        # Update task status
        self.update_state(
            state="PROGRESS",
            meta={"status": "Starting ingestion", "file_path": file_path}
        )
        
        # Get database session
        db = get_db_session()
        
        # Run async ingestion in event loop
        async def run_ingestion():
            ingest_service = get_ingest_service()
            return await ingest_service.ingest_file(
                file_path=Path(file_path),
                db=db,
                metadata=metadata,
                chunking_strategy=chunking_strategy,
                company_id=company_id
            )
        
        # Create new event loop for the task
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
        try:
            result = loop.run_until_complete(run_ingestion())
            
            logger.info(f"Completed async file ingestion: {file_path}")
            return {
                "status": "SUCCESS",
                "result": result
            }
            
        finally:
            loop.close()
            
    except Exception as e:
        logger.error(f"Error in async file ingestion {file_path}: {e}")
        
        # Update task with error
        self.update_state(
            state="FAILURE",
            meta={"status": "Failed", "error": str(e), "file_path": file_path}
        )
        
        return {
            "status": "FAILURE",
            "error": str(e),
            "file_path": file_path
        }

@celery_app.task(bind=True, name="ingest_text_async")
def ingest_text_task(
    self,
    text: str,
    source_name: str,
    metadata: Optional[Dict[str, Any]] = None,
    content_type: str = "text",
    company_id: Optional[str] = None
) -> Dict[str, Any]:
    logger.info(f"Starting async text ingestion task: {source_name}")
    
    try:
        # Update task status
        self.update_state(
            state="PROGRESS",
            meta={"status": "Starting text ingestion", "source_name": source_name}
        )
        
        # Get database session
        db = get_db_session()
        
        # Run async ingestion
        async def run_ingestion():
            ingest_service = get_ingest_service()
            return await ingest_service.ingest_text(
                text=text,
                db=db,
                source_name=source_name,
                metadata=metadata,
                content_type=content_type,
                company_id=company_id
            )
        
        # Create new event loop
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
        try:
            result = loop.run_until_complete(run_ingestion())
            
            logger.info(f"Completed async text ingestion: {source_name}")
            return {
                "status": "SUCCESS",
                "result": result
            }
            
        finally:
            loop.close()
            
    except Exception as e:
        logger.error(f"Error in async text ingestion {source_name}: {e}")
        
        self.update_state(
            state="FAILURE",
            meta={"status": "Failed", "error": str(e), "source_name": source_name}
        )
        
        return {
            "status": "FAILURE",
            "error": str(e),
            "source_name": source_name
        }

@celery_app.task(bind=True, name="batch_ingest_files_async")
def batch_ingest_files_task(
    self,
    file_paths: List[str],
    metadata: Optional[Dict[str, Any]] = None,
    chunking_strategy: str = "smart",
    company_id: Optional[str] = None,
    max_concurrent: int = 3
) -> Dict[str, Any]:
    logger.info(f"Starting async batch ingestion task: {len(file_paths)} files")
    
    try:
        # Update task status
        self.update_state(
            state="PROGRESS",
            meta={
                "status": "Starting batch ingestion",
                "total_files": len(file_paths),
                "processed": 0
            }
        )
        
        # Get database session
        db = get_db_session()
        
        # Run async batch ingestion
        async def run_batch_ingestion():
            ingest_service = get_ingest_service()
            
            # Convert string paths to Path objects
            paths = [Path(fp) for fp in file_paths]
            
            return await ingest_service.batch_ingest_files(
                file_paths=paths,
                db=db,
                metadata=metadata,
                company_id=company_id,
                max_concurrent=max_concurrent
            )
        
        # Create new event loop
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
        try:
            results = loop.run_until_complete(run_batch_ingestion())
            
            successful = sum(1 for r in results if r["status"] == "success")
            
            logger.info(f"Completed async batch ingestion: {successful}/{len(file_paths)} successful")
            
            return {
                "status": "SUCCESS",
                "total_files": len(file_paths),
                "successful": successful,
                "failed": len(file_paths) - successful,
                "results": results
            }
            
        finally:
            loop.close()
            
    except Exception as e:
        logger.error(f"Error in async batch ingestion: {e}")
        
        self.update_state(
            state="FAILURE",
            meta={"status": "Failed", "error": str(e), "total_files": len(file_paths)}
        )
        
        return {
            "status": "FAILURE",
            "error": str(e),
            "total_files": len(file_paths)
        }

@celery_app.task(bind=True, name="reindex_document")
def reindex_document_task(
    self,
    document_id: str,
    new_chunking_strategy: Optional[str] = None
) -> Dict[str, Any]:
    logger.info(f"Starting document reindexing task: {document_id}")
    
    try:
        # Update task status
        self.update_state(
            state="PROGRESS",
            meta={"status": "Starting reindexing", "document_id": document_id}
        )
        
        # Get database session
        db = get_db_session()
        
        # Get document
        from app.repositories.document_repo import DocumentRepo
        document = DocumentRepo.get_by_id(db, document_id)
        
        if not document:
            raise ValueError(f"Document not found: {document_id}")
        
        # Delete old vectors from Pinecone
        old_vector_ids = document.doc_metadata.get("vector_ids", [])
        if old_vector_ids:
            from app.utils.pinecone_client import get_or_create_index
            index = get_or_create_index()
            index.delete(ids=old_vector_ids)
            logger.info(f"Deleted {len(old_vector_ids)} old vectors")
        
        # Re-ingest based on document type
        async def run_reindexing():
            ingest_service = get_ingest_service()
            
            if document.doc_type == "file":
                # Re-ingest file
                file_path = document.doc_metadata.get("file_path")
                if not file_path or not Path(file_path).exists():
                    raise ValueError(f"Original file not found: {file_path}")
                
                return await ingest_service.ingest_file(
                    file_path=Path(file_path),
                    db=db,
                    metadata=document.doc_metadata,
                    chunking_strategy=new_chunking_strategy or "smart",
                    company_id=document.company_id
                )
            else:
                # Re-ingest text
                return await ingest_service.ingest_text(
                    text=document.content,
                    db=db,
                    source_name=document.title,
                    metadata=document.doc_metadata,
                    content_type=document.doc_metadata.get("content_type", "text"),
                    company_id=document.company_id
                )
        
        # Create new event loop
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
        try:
            result = loop.run_until_complete(run_reindexing())
            
            # Delete old document record
            DocumentRepo.delete(db, document_id)
            
            logger.info(f"Completed document reindexing: {document_id}")
            return {
                "status": "SUCCESS",
                "old_document_id": document_id,
                "new_document_id": result["document_id"],
                "result": result
            }
            
        finally:
            loop.close()
            
    except Exception as e:
        logger.error(f"Error reindexing document {document_id}: {e}")
        
        self.update_state(
            state="FAILURE",
            meta={"status": "Failed", "error": str(e), "document_id": document_id}
        )
        
        return {
            "status": "FAILURE",
            "error": str(e),
            "document_id": document_id
        }

@celery_app.task(name="cleanup_old_vectors")
def cleanup_old_vectors_task(days_old: int = 30) -> Dict[str, Any]:
    logger.info(f"Starting vector cleanup task: {days_old} days old")
    
    try:
        from datetime import datetime, timedelta
        from app.utils.pinecone_client import get_or_create_index
        from app.repositories.document_repo import DocumentRepo
        
        # Get database session
        db = get_db_session()
        
        # Get all document vector IDs
        documents = DocumentRepo.list_all(db)
        active_vector_ids = set()
        
        for doc in documents:
            vector_ids = doc.doc_metadata.get("vector_ids", [])
            active_vector_ids.update(vector_ids)
        
        # Get all vectors from Pinecone (this is expensive, use carefully)
        index = get_or_create_index()
        
        # For now, we'll just return the count of active vectors
        # In production, you'd want to implement more sophisticated cleanup
        
        logger.info(f"Vector cleanup completed: {len(active_vector_ids)} active vectors")
        
        return {
            "status": "SUCCESS",
            "active_vectors": len(active_vector_ids),
            "cleanup_date": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Error in vector cleanup: {e}")
        return {
            "status": "FAILURE",
            "error": str(e)
        }
