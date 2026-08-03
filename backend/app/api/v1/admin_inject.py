import logging
import uuid
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Query
from sqlmodel import Session, select, func, or_
from pathlib import Path

from app.db.session import get_session
from app.services.ingest_service import get_ingest_service
from app.utils.s3_client import get_s3_client
from app.models.document import Document
from app.models.message import Message, MessageRole
from app.models.session import Session as ChatSession
from app.repositories.document_repo import DocumentRepo
from app.schemas.ingest import (
    PresignRequest,
    PresignResponse,
    UploadData,
    CompleteUploadRequest,
    IngestTextRequest,
    IngestResponse,
    DocumentStatusResponse
)
from app.api.dep import get_current_user, require_admin
from app.models.user import User
from app.core.config import settings
from app.db.seed import DatabaseSeeder

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/admin/ingest", tags=["admin", "ingestion"])

@router.post("/create-admin")
async def create_admin_user(
    db: Session = Depends(get_session)
):
    """
    Create the admin user with credentials admin@eloquent.ai / password123
    """
    try:
        seeder = DatabaseSeeder(db)
        
        # Create admin user with the requested credentials
        admin_user = seeder.create_admin_user(
            username="admin",
            password="password123",
            email="admin@eloquent.ai"
        )
        
        return {
            "message": "Admin user created successfully",
            "user": {
                "id": admin_user.id,
                "username": admin_user.username,
                "email": admin_user.email,
                "role": admin_user.role,
                "is_active": admin_user.is_active
            }
        }
        
    except Exception as e:
        logger.error(f"Error creating admin user: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to create admin user: {str(e)}")

def _serialize_document(document: Document) -> Dict[str, Any]:
    """Flatten a Document row into the shape the admin dashboard consumes."""
    metadata = document.doc_metadata or {}

    return {
        "id": document.id,
        "title": document.title,
        "category": document.category,
        "doc_type": document.doc_type,
        "status": document.status,
        "s3_path": document.s3_path,
        "created_at": document.created_at,
        "indexed_at": document.indexed_at,
        "error_message": document.error_message,
        "total_chunks": document.total_chunks or 0,
        "embedding_model": document.embedding_model,
        "chunking_strategy": document.chunking_strategy,
        "file_size": metadata.get("file_size") or metadata.get("size") or 0,
        "content_type": metadata.get("content_type"),
        "uploaded_by": metadata.get("uploaded_by_email"),
        "metadata": metadata,
    }


def _bucket_by_day(rows: List[Any], days: int) -> Dict[str, int]:
    """Turn (day, count) rows into a dense {ISO date: count} map covering `days` days."""
    today = datetime.utcnow().date()
    buckets = {
        (today - timedelta(days=offset)).isoformat(): 0
        for offset in range(days - 1, -1, -1)
    }

    for day, count in rows:
        if day is None:
            continue
        # SQLite returns a string, Postgres a date object
        key = day if isinstance(day, str) else day.isoformat()
        key = key[:10]
        if key in buckets:
            buckets[key] = int(count)

    return buckets


@router.get("/documents")
async def list_documents(
    page: int = Query(1, ge=1, description="1-indexed page number"),
    limit: int = Query(20, ge=1, le=100, description="Documents per page"),
    status: Optional[str] = Query(None, description="Filter by ingestion status"),
    category: Optional[str] = Query(None, description="Filter by category"),
    q: Optional[str] = Query(None, description="Search document titles"),
    db: Session = Depends(get_session),
    current_user: User = Depends(require_admin),
):
    """
    Paginated document listing for the admin dashboard, with optional
    status/category filters and title search.
    """
    try:
        filters = []
        if status:
            filters.append(Document.status == status)
        if category:
            filters.append(Document.category == category)
        if q:
            filters.append(Document.title.ilike(f"%{q}%"))

        count_statement = select(func.count(Document.id))
        page_statement = select(Document)
        for condition in filters:
            count_statement = count_statement.where(condition)
            page_statement = page_statement.where(condition)

        total = db.exec(count_statement).one()

        documents = db.exec(
            page_statement
            .order_by(Document.created_at.desc())
            .offset((page - 1) * limit)
            .limit(limit)
        ).all()

        return {
            "documents": [_serialize_document(document) for document in documents],
            "total": total,
            "page": page,
            "limit": limit,
            "pages": max(1, (total + limit - 1) // limit),
        }

    except Exception as e:
        logger.error(f"Error listing documents: {e}")
        raise HTTPException(status_code=500, detail="Failed to list documents")


@router.get("/stats")
async def get_ingest_stats(
    days: int = Query(14, ge=1, le=90, description="Days of activity history"),
    db: Session = Depends(get_session),
    current_user: User = Depends(require_admin),
):
    """
    Aggregate knowledge-base and conversation metrics powering the admin dashboard.
    """
    try:
        since = datetime.utcnow() - timedelta(days=days - 1)
        since = since.replace(hour=0, minute=0, second=0, microsecond=0)

        # --- Document counts by status -------------------------------------
        status_rows = db.exec(
            select(Document.status, func.count(Document.id)).group_by(Document.status)
        ).all()
        status_counts = {row[0]: int(row[1]) for row in status_rows}

        total_documents = sum(status_counts.values())
        total_chunks = int(db.exec(select(func.coalesce(func.sum(Document.total_chunks), 0))).one())

        # --- Category breakdown --------------------------------------------
        category_rows = db.exec(
            select(Document.category, func.count(Document.id)).group_by(Document.category)
        ).all()
        category_counts = {(row[0] or "uncategorized"): int(row[1]) for row in category_rows}

        # --- Document activity over time ------------------------------------
        uploaded_rows = db.exec(
            select(func.date(Document.created_at), func.count(Document.id))
            .where(Document.created_at >= since)
            .group_by(func.date(Document.created_at))
        ).all()
        indexed_rows = db.exec(
            select(func.date(Document.indexed_at), func.count(Document.id))
            .where(Document.indexed_at.is_not(None), Document.indexed_at >= since)
            .group_by(func.date(Document.indexed_at))
        ).all()
        failed_rows = db.exec(
            select(func.date(Document.created_at), func.count(Document.id))
            .where(Document.status == "failed", Document.created_at >= since)
            .group_by(func.date(Document.created_at))
        ).all()

        uploaded = _bucket_by_day(uploaded_rows, days)
        processed = _bucket_by_day(indexed_rows, days)
        failed = _bucket_by_day(failed_rows, days)

        recent_activity = [
            {
                "date": day,
                "uploaded": uploaded[day],
                "processed": processed[day],
                "failed": failed[day],
            }
            for day in uploaded
        ]

        # --- Conversation metrics -------------------------------------------
        total_sessions = int(db.exec(select(func.count(ChatSession.id))).one())
        total_messages = int(db.exec(select(func.count(Message.id))).one())
        user_messages = int(
            db.exec(
                select(func.count(Message.id)).where(Message.role == MessageRole.USER)
            ).one()
        )
        bot_messages = int(
            db.exec(
                select(func.count(Message.id)).where(Message.role == MessageRole.BOT)
            ).one()
        )

        user_message_rows = db.exec(
            select(func.date(Message.created_at), func.count(Message.id))
            .where(Message.created_at >= since, Message.role == MessageRole.USER)
            .group_by(func.date(Message.created_at))
        ).all()
        bot_message_rows = db.exec(
            select(func.date(Message.created_at), func.count(Message.id))
            .where(Message.created_at >= since, Message.role == MessageRole.BOT)
            .group_by(func.date(Message.created_at))
        ).all()
        session_rows = db.exec(
            select(func.date(ChatSession.created_at), func.count(ChatSession.id))
            .where(ChatSession.created_at >= since)
            .group_by(func.date(ChatSession.created_at))
        ).all()

        user_series = _bucket_by_day(user_message_rows, days)
        bot_series = _bucket_by_day(bot_message_rows, days)
        session_series = _bucket_by_day(session_rows, days)

        message_activity = [
            {
                "date": day,
                "user": user_series[day],
                "bot": bot_series[day],
                "sessions": session_series[day],
            }
            for day in user_series
        ]

        # --- Audience ---------------------------------------------------------
        total_users = int(db.exec(select(func.count(User.id))).one())
        anonymous_users = int(
            db.exec(select(func.count(User.id)).where(User.is_anonymous == True)).one()  # noqa: E712
        )

        indexed_documents = status_counts.get("indexed", 0)

        return {
            # Keys consumed by the existing frontend ingestService contract
            "totalDocuments": total_documents,
            "pendingDocuments": status_counts.get("pending", 0),
            "processingDocuments": status_counts.get("processing", 0)
            + status_counts.get("reindexing", 0),
            "indexedDocuments": indexed_documents,
            "failedDocuments": status_counts.get("failed", 0),
            "totalSize": 0,
            "categoryCounts": category_counts,
            "recentActivity": recent_activity,
            # Richer dashboard metrics
            "totalChunks": total_chunks,
            "messageActivity": message_activity,
            "conversations": {
                "totalSessions": total_sessions,
                "totalMessages": total_messages,
                "userMessages": user_messages,
                "botMessages": bot_messages,
                "avgMessagesPerSession": round(total_messages / total_sessions, 1)
                if total_sessions
                else 0.0,
            },
            "users": {
                "total": total_users,
                "anonymous": anonymous_users,
                "registered": total_users - anonymous_users,
            },
            "indexHealth": {
                "indexedRatio": round(indexed_documents / total_documents, 4)
                if total_documents
                else 0.0,
                "avgChunksPerDocument": round(total_chunks / indexed_documents, 1)
                if indexed_documents
                else 0.0,
            },
            "generatedAt": datetime.utcnow(),
        }

    except Exception as e:
        logger.error(f"Error building ingest stats: {e}")
        raise HTTPException(status_code=500, detail="Failed to build statistics")


@router.post("/presign", response_model=PresignResponse)
async def create_presigned_upload(
    request: PresignRequest,
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    try:
        # Validate file type
        file_extension = Path(request.file_name).suffix.lower().lstrip('.')
        if file_extension not in settings.ALLOWED_FILE_TYPES:
            raise HTTPException(
                status_code=400,
                detail=f"File type '{file_extension}' not allowed. Allowed types: {settings.ALLOWED_FILE_TYPES}"
            )
        
        logger.info(f"Creating presigned upload for: {request.file_name}")
        
        # Generate presigned POST
        s3_client = get_s3_client()
        max_size = settings.MAX_FILE_SIZE_MB * 1024 * 1024
        
        presigned_data = s3_client.generate_presigned_post(
            file_name=request.file_name,
            content_type=request.content_type,
            max_file_size=max_size
        )
        
        # Create document record
        document = Document(
            id=str(uuid.uuid4()),
            company_id=request.company_id,
            title=request.file_name,
            doc_type="s3_file",
            category=request.category,
            s3_path=presigned_data["fields"]["key"],
            status="pending",
            doc_metadata={
                "original_filename": request.file_name,
                "content_type": request.content_type,
                "file_extension": file_extension,
                "upload_metadata": request.metadata or {},
                "uploaded_by_user_id": current_user.id,
                "uploaded_by_email": current_user.email,
                "uploaded_by_role": current_user.role.value,
                "is_admin_upload": current_user.is_admin()
            }
        )
        
        db.add(document)
        db.commit()
        db.refresh(document)
        
        logger.info(f"Created document record: {document.id}")
        
        return PresignResponse(
            upload={
                "url": presigned_data["url"],
                "fields": presigned_data["fields"]
            },
            document_id=document.id,
            expires_in=3600
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating presigned upload: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to create presigned upload: {str(e)}")

@router.post("/complete/{document_id}")
async def complete_upload(
    document_id: str,
    background_tasks: BackgroundTasks,
    request: Optional[CompleteUploadRequest] = None,
    db: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
   
    try:
        # Get document
        document = DocumentRepo.get_by_id(db, document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        if document.status != "pending":
            raise HTTPException(
                status_code=400, 
                detail=f"Document already processed (status: {document.status})"
            )
        
        logger.info(f"Completing upload for document: {document_id}")
        
        # Verify file exists in S3
        s3_client = get_s3_client()
        if not s3_client.file_exists(document.s3_path):
            raise HTTPException(
                status_code=400,
                detail="File not found in S3. Upload may have failed."
            )
        
        # Update document status
        document.status = "processing"
        if request and request.additional_metadata:
            document.doc_metadata.update(request.additional_metadata)
        
        db.add(document)
        db.commit()
        
        # Enqueue background processing using our LangChain ingest service
        ingest_service = get_ingest_service()
        background_tasks.add_task(
            ingest_service.process_s3_document,
            document_id=document_id
        )
        
        logger.info(f"Enqueued processing for document: {document_id}")
        
        return {
            "message": "Document processing started",
            "document_id": document_id,
            "status": "processing"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error completing upload for {document_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to complete upload: {str(e)}")

@router.post("/text", response_model=IngestResponse)
async def ingest_text_content(
    request: IngestTextRequest,
    db: Session = Depends(get_session)
):
    """
    Ingest raw text content directly (no S3 involved).
    This endpoint maintains backward compatibility for direct text ingestion.
    
    Args:
        request: Text ingestion request
        db: Database session
        
    Returns:
        Ingestion results with document ID and statistics
        
    Raises:
        HTTPException: If ingestion fails
    """
    logger.info(f"Starting direct text ingestion: {request.source_name}")
    
    try:
        ingest_service = get_ingest_service()
        result = await ingest_service.ingest_text(
            text=request.text,
            db=db,
            source_name=request.source_name,
            metadata=request.metadata,
            content_type=request.content_type,
            company_id=request.company_id
        )
        
        logger.info(f"Successfully ingested text: {request.source_name}")
        return IngestResponse(**result)
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error ingesting text {request.source_name}: {e}")
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(e)}")

@router.get("/status/{document_id}", response_model=DocumentStatusResponse)
@router.get("/documents/{document_id}", response_model=DocumentStatusResponse)
async def get_document_status(
    document_id: str,
    db: Session = Depends(get_session)
):
    """
    Get the current status of a document ingestion.
    
    Args:
        document_id: Document ID to check
        db: Database session
        
    Returns:
        Document status and metadata
        
    Raises:
        HTTPException: If document not found
    """
    try:
        document = DocumentRepo.get_by_id(db, document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        return DocumentStatusResponse(
            document_id=document.id,
            title=document.title,
            category=document.category,
            status=document.status,
            created_at=document.created_at,
            indexed_at=document.indexed_at,
            error_message=document.error_message,
            total_chunks=document.total_chunks,
            embedding_model=document.embedding_model,
            chunking_strategy=document.chunking_strategy,
            metadata=document.doc_metadata
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting document status {document_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to get document status")

@router.post("/reindex/{document_id}")
async def reindex_document(
    document_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_session)
):
    """
    Reindex an existing document with the latest processing pipeline.
    
    Args:
        document_id: Document ID to reindex
        background_tasks: FastAPI background tasks
        db: Database session
        
    Returns:
        Confirmation message
        
    Raises:
        HTTPException: If document not found or cannot be reindexed
    """
    try:
        document = DocumentRepo.get_by_id(db, document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        if document.status == "processing":
            raise HTTPException(
                status_code=400,
                detail="Document is currently being processed. Please wait."
            )
        
        logger.info(f"Starting reindex for document: {document_id}")
        
        # Update status
        document.status = "reindexing"
        document.error_message = None
        db.add(document)
        db.commit()
        
        # Enqueue reprocessing
        ingest_service = get_ingest_service()
        if document.doc_type == "s3_file":
            background_tasks.add_task(
                ingest_service.process_s3_document,
                document_id=document_id,
                is_reindex=True
            )
        else:
            # For text documents, re-process the stored content
            background_tasks.add_task(
                ingest_service.reprocess_text_document,
                document_id=document_id
            )
        
        logger.info(f"Enqueued reindexing for document: {document_id}")
        
        return {
            "message": f"Reindexing started for document: {document.title}",
            "document_id": document_id,
            "status": "reindexing"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error reindexing document {document_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to start reindexing")

@router.delete("/document/{document_id}")
@router.delete("/documents/{document_id}")
async def delete_document(
    document_id: str,
    db: Session = Depends(get_session)
):
    """
    Delete a document and its associated vectors from Pinecone and S3.
    
    Args:
        document_id: Document ID to delete
        db: Database session
        
    Returns:
        Deletion confirmation
        
    Raises:
        HTTPException: If deletion fails
    """
    try:
        document = DocumentRepo.get_by_id(db, document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        logger.info(f"Deleting document: {document_id}")
        
        # Delete vectors from Pinecone
        vectors_deleted = 0
        if document.vector_ids:
            from app.utils.pinecone_client import get_or_create_index
            index = get_or_create_index()
            index.delete(ids=document.vector_ids)
            vectors_deleted = len(document.vector_ids)
            logger.info(f"Deleted {vectors_deleted} vectors from Pinecone")
        
        # Delete file from S3 if it's an S3 document
        s3_deleted = False
        if document.doc_type == "s3_file" and document.s3_path:
            s3_client = get_s3_client()
            s3_deleted = s3_client.delete_file(document.s3_path)
        
        # Delete document record
        DocumentRepo.delete(db, document_id)
        
        logger.info(f"Successfully deleted document: {document_id}")
        
        return {
            "message": f"Document '{document.title}' deleted successfully",
            "document_id": document_id,
            "vectors_deleted": vectors_deleted,
            "s3_file_deleted": s3_deleted
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting document {document_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete document")