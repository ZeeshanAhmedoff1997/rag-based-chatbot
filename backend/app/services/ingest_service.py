import logging
import asyncio
from typing import List, Dict, Any, Optional, Union
from pathlib import Path
from sqlmodel import Session

# LangChain imports
from langchain_core.documents import Document
from langchain_community.document_loaders import (
    PyPDFLoader,
    TextLoader,
    CSVLoader,
    JSONLoader,
    UnstructuredMarkdownLoader,
    UnstructuredHTMLLoader
)

# Internal imports
from app.utils.chunking import get_chunking_service
from app.utils.embeddings import get_embedding_service
from app.services.retriever import get_langchain_retriever
from app.repositories.document_repo import DocumentRepo
from app.models.document import Document as DocumentModel
from app.utils.pinecone_client import get_or_create_index
from app.utils.s3_client import get_s3_client
from app.core.config import settings
import tempfile
import os
from datetime import datetime
import json

logger = logging.getLogger(__name__)

class LangChainIngestService:
    
    def __init__(self):
        self.chunking_service = get_chunking_service()
        self.embedding_service = get_embedding_service()
        self.supported_formats = {
            '.pdf': PyPDFLoader,
            '.txt': TextLoader,
            '.csv': CSVLoader,
            '.json': JSONLoader,
            '.md': UnstructuredMarkdownLoader,
            '.html': UnstructuredHTMLLoader
        }
        logger.info("Initialized LangChain ingestion service")
    
    async def ingest_file(
        self,
        file_path: Union[str, Path],
        db: Session,
        metadata: Optional[Dict[str, Any]] = None,
        chunking_strategy: str = "smart",
        company_id: Optional[str] = None
    ) -> Dict[str, Any]:
        file_path = Path(file_path)
        
        if not file_path.exists():
            raise ValueError(f"File does not exist: {file_path}")
        
        file_extension = file_path.suffix.lower()
        if file_extension not in self.supported_formats:
            raise ValueError(f"Unsupported file format: {file_extension}")
        
        logger.info(f"Starting LangChain ingestion for: {file_path}")
        
        try:
            # 1️⃣ Load document using appropriate LangChain loader
            documents = await self._load_document(file_path, metadata)
            
            # 2️⃣ Chunk documents using LangChain text splitters
            chunks = await self._chunk_documents(documents, chunking_strategy, file_extension)
            
            # 3️⃣ Generate embeddings using LangChain OpenAI embeddings
            embeddings = await self._generate_embeddings(chunks)
            
            # 4️⃣ Store in Pinecone using LangChain vector store
            vector_ids = await self._store_in_pinecone(chunks, embeddings)
            
            # 5️⃣ Store document metadata in PostgreSQL
            doc_record = await self._store_document_record(
                db, file_path, chunks, vector_ids, metadata, company_id
            )
            
            result = {
                "status": "success",
                "document_id": doc_record.id,
                "file_path": str(file_path),
                "total_chunks": len(chunks),
                "total_embeddings": len(embeddings),
                "vector_ids": vector_ids,
                "chunking_strategy": chunking_strategy,
                "processing_stats": {
                    "file_size_bytes": file_path.stat().st_size,
                    "total_characters": sum(len(chunk.page_content) for chunk in chunks),
                    "avg_chunk_size": sum(len(chunk.page_content) for chunk in chunks) // len(chunks) if chunks else 0
                }
            }
            
            logger.info(f"Successfully ingested {file_path}: {len(chunks)} chunks, {len(embeddings)} embeddings")
            return result
            
        except Exception as e:
            logger.error(f"Error ingesting {file_path}: {e}")
            raise
    
    async def ingest_text(
        self,
        text: str,
        db: Session,
        source_name: str,
        metadata: Optional[Dict[str, Any]] = None,
        content_type: str = "text",
        company_id: Optional[str] = None
    ) -> Dict[str, Any]:
        if not text or not text.strip():
            raise ValueError("Text cannot be empty")
        
        logger.info(f"Starting LangChain text ingestion: {source_name}")
        
        try:
            # Create document
            base_metadata = {
                "source": source_name,
                "content_type": content_type,
                **(metadata or {})
            }
            
            # 1️⃣ Smart chunk the text
            chunks = self.chunking_service.smart_chunk_by_content_type(
                text=text,
                content_type=content_type,
                metadata=base_metadata
            )
            
            # 2️⃣ Generate embeddings
            embeddings = await self._generate_embeddings(chunks)
            
            # 3️⃣ Store in Pinecone
            vector_ids = await self._store_in_pinecone(chunks, embeddings)
            
            # 4️⃣ Store document record
            doc_record = await self._store_text_record(
                db, source_name, text, chunks, vector_ids, base_metadata, company_id
            )
            
            result = {
                "status": "success",
                "document_id": doc_record.id,
                "source_name": source_name,
                "total_chunks": len(chunks),
                "total_embeddings": len(embeddings),
                "vector_ids": vector_ids,
                "content_type": content_type
            }
            
            logger.info(f"Successfully ingested text '{source_name}': {len(chunks)} chunks")
            return result
            
        except Exception as e:
            logger.error(f"Error ingesting text '{source_name}': {e}")
            raise
    
    async def batch_ingest_files(
        self,
        file_paths: List[Union[str, Path]],
        db: Session,
        metadata: Optional[Dict[str, Any]] = None,
        company_id: Optional[str] = None,
        max_concurrent: int = 3
    ) -> List[Dict[str, Any]]:
        logger.info(f"Starting batch ingestion of {len(file_paths)} files")
        
        semaphore = asyncio.Semaphore(max_concurrent)
        
        async def ingest_with_semaphore(file_path):
            async with semaphore:
                try:
                    return await self.ingest_file(file_path, db, metadata, company_id=company_id)
                except Exception as e:
                    logger.error(f"Failed to ingest {file_path}: {e}")
                    return {
                        "status": "error",
                        "file_path": str(file_path),
                        "error": str(e)
                    }
        
        results = await asyncio.gather(*[
            ingest_with_semaphore(file_path) for file_path in file_paths
        ])
        
        successful = sum(1 for r in results if r["status"] == "success")
        logger.info(f"Batch ingestion complete: {successful}/{len(file_paths)} successful")
        
        return results
    
    async def _load_document(self, file_path: Path, metadata: Optional[Dict[str, Any]]) -> List[Document]:
        file_extension = file_path.suffix.lower()
        loader_class = self.supported_formats[file_extension]
        
        logger.info(f"Loading {file_path} using {loader_class.__name__}")
        
        try:
            # Create loader
            if file_extension == '.json':
                loader = loader_class(file_path, jq_schema='.', text_content=False)
            else:
                loader = loader_class(str(file_path))
            
            # Load documents
            documents = loader.load()
            
            # Add metadata
            for doc in documents:
                doc.metadata.update({
                    "source": str(file_path),
                    "file_name": file_path.name,
                    "file_extension": file_extension,
                    **(metadata or {})
                })
            
            logger.info(f"Loaded {len(documents)} documents from {file_path}")
            return documents
            
        except Exception as e:
            logger.error(f"Error loading {file_path}: {e}")
            raise
    
    async def _chunk_documents(
        self, 
        documents: List[Document], 
        strategy: str, 
        file_extension: str
    ) -> List[Document]:
        if strategy == "smart":
            # Determine content type from file extension
            content_type_map = {
                '.pdf': 'pdf',
                '.md': 'markdown',
                '.html': 'html',
                '.txt': 'text',
                '.csv': 'structured',
                '.json': 'structured'
            }
            content_type = content_type_map.get(file_extension, 'text')
            
            all_chunks = []
            for doc in documents:
                chunks = self.chunking_service.smart_chunk_by_content_type(
                    text=doc.page_content,
                    content_type=content_type,
                    metadata=doc.metadata
                )
                all_chunks.extend(chunks)
            
            return all_chunks
        else:
            return self.chunking_service.chunk_documents(documents, strategy)
    
    async def _generate_embeddings(self, chunks: List[Document]) -> List[List[float]]:
        if not chunks:
            return []
        
        texts = [chunk.page_content for chunk in chunks]
        return await self.embedding_service.embed_texts(texts)
    
    async def _store_in_pinecone(self, chunks: List[Document], embeddings: List[List[float]]) -> List[str]:
        if not chunks or not embeddings:
            return []
        
        index = get_or_create_index()
        
        # Prepare vectors for upsert
        vectors = []
        for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            vector_id = f"doc_{hash(chunk.page_content)}_{i}"
            
            # Prepare metadata for Pinecone
            metadata = {
                "text": chunk.page_content,
                **chunk.metadata
            }
            pinecone_metadata = self._sanitize_metadata(metadata)
            
            vectors.append({
                "id": vector_id,
                "values": embedding,
                "metadata": pinecone_metadata
            })
        
        # Upsert in batches
        batch_size = 100
        vector_ids = []
        
        for i in range(0, len(vectors), batch_size):
            batch = vectors[i:i + batch_size]
            index.upsert(vectors=batch)
            vector_ids.extend([v["id"] for v in batch])
        
        logger.info(f"Stored {len(vector_ids)} vectors in Pinecone")
        return vector_ids
    
    async def _store_document_record(
        self,
        db: Session,
        file_path: Path,
        chunks: List[Document],
        vector_ids: List[str],
        metadata: Optional[Dict[str, Any]],
        company_id: Optional[str]
    ) -> DocumentModel:
        doc_metadata = {
            "file_name": file_path.name,
            "file_path": str(file_path),
            "file_size": file_path.stat().st_size,
            "total_chunks": len(chunks),
            "vector_ids": vector_ids,
            "ingestion_method": "langchain",
            **(metadata or {})
        }
        
        return DocumentRepo.create(
            db=db,
            title=file_path.name,
            content=f"Processed {len(chunks)} chunks from {file_path.name}",
            doc_type="file",
            source=str(file_path),
            doc_metadata=doc_metadata,
            company_id=company_id
        )
    
    async def _store_text_record(
        self,
        db: Session,
        source_name: str,
        text: str,
        chunks: List[Document],
        vector_ids: List[str],
        metadata: Dict[str, Any],
        company_id: Optional[str]
    ) -> DocumentModel:
        doc_metadata = {
            "source_name": source_name,
            "content_length": len(text),
            "total_chunks": len(chunks),
            "vector_ids": vector_ids,
            "ingestion_method": "langchain_text",
            **metadata
        }
        
        # Create document record for text ingestion (no S3 path needed)
        document = DocumentModel(
            title=source_name,
            doc_type="text",
            category=metadata.get("category"),
            s3_path=None,  # No S3 path for direct text ingestion
            status="indexed",  # Text documents are processed immediately
            indexed_at=datetime.utcnow(),
            total_chunks=len(chunks),
            vector_ids=vector_ids,
            embedding_model=settings.OPENAI_EMBEDDING_MODEL,
            chunking_strategy="smart",
            doc_metadata=doc_metadata,
            company_id=company_id
        )
        
        db.add(document)
        db.commit()
        db.refresh(document)
        
        return document

    async def process_s3_document(self, document_id: str, is_reindex: bool = False) -> Dict[str, Any]:
        from app.db.session import get_session
        
        # Get database session
        db = next(get_session())
        
        try:
            # Get document record
            document = DocumentRepo.get_by_id(db, document_id)
            if not document:
                raise ValueError(f"Document not found: {document_id}")
            
            logger.info(f"Processing S3 document: {document.title} (ID: {document_id})")
            
            # Download file from S3 to temporary location
            temp_file_path = await self._download_from_s3(document.s3_path)
            
            try:
                # Extract text using appropriate LangChain loader
                documents = await self._load_s3_document(temp_file_path, document)
                
                # Determine content type from file extension
                file_extension = Path(document.title).suffix.lower()
                content_type = self._get_content_type_from_extension(file_extension)
                
                # Chunk documents using LangChain
                chunks = await self._chunk_s3_documents(documents, content_type)
                
                # Generate embeddings
                embeddings = await self._generate_embeddings(chunks)
                
                # If reindexing, delete old vectors first
                if is_reindex and document.vector_ids:
                    await self._delete_old_vectors(document.vector_ids)
                
                # Store in Pinecone
                vector_ids = await self._store_in_pinecone(chunks, embeddings)
                
                # Update document record with success
                await self._update_document_success(
                    db, document, chunks, vector_ids, content_type
                )
                
                logger.info(f"Successfully processed S3 document: {document.title}")
                
                return {
                    "status": "success",
                    "document_id": document_id,
                    "total_chunks": len(chunks),
                    "vector_ids": vector_ids
                }
                
            finally:
                # Clean up temporary file
                if os.path.exists(temp_file_path):
                    os.unlink(temp_file_path)
                
        except Exception as e:
            logger.error(f"Error processing S3 document {document_id}: {e}")
            
            # Update document with error status
            try:
                document = DocumentRepo.get_by_id(db, document_id)
                if document:
                    document.status = "failed"
                    document.error_message = str(e)
                    db.add(document)
                    db.commit()
            except Exception as db_error:
                logger.error(f"Failed to update document error status: {db_error}")
            
            raise
    
    async def reprocess_text_document(self, document_id: str) -> Dict[str, Any]:
        from app.db.session import get_session
        
        db = next(get_session())
        
        try:
            document = DocumentRepo.get_by_id(db, document_id)
            if not document:
                raise ValueError(f"Document not found: {document_id}")
            
            if not document.content:
                raise ValueError(f"No content found for document: {document_id}")
            
            logger.info(f"Reprocessing text document: {document.title}")
            
            # Delete old vectors if they exist
            if document.vector_ids:
                await self._delete_old_vectors(document.vector_ids)
            
            # Re-process the text content
            content_type = document.doc_metadata.get("content_type", "text")
            chunks = self.chunking_service.smart_chunk_by_content_type(
                text=document.content,
                content_type=content_type,
                metadata={
                    "source": document.title,
                    "category": document.category,
                    "doc_id": document.id
                }
            )
            
            # Generate new embeddings
            embeddings = await self._generate_embeddings(chunks)
            
            # Store in Pinecone
            vector_ids = await self._store_in_pinecone(chunks, embeddings)
            
            # Update document record
            await self._update_document_success(
                db, document, chunks, vector_ids, content_type
            )
            
            logger.info(f"Successfully reprocessed text document: {document.title}")
            
            return {
                "status": "success",
                "document_id": document_id,
                "total_chunks": len(chunks),
                "vector_ids": vector_ids
            }
            
        except Exception as e:
            logger.error(f"Error reprocessing text document {document_id}: {e}")
            
            # Update document with error status
            try:
                document = DocumentRepo.get_by_id(db, document_id)
                if document:
                    document.status = "failed"
                    document.error_message = str(e)
                    db.add(document)
                    db.commit()
            except Exception as db_error:
                logger.error(f"Failed to update document error status: {db_error}")
            
            raise
    
    async def _download_from_s3(self, s3_path: str) -> str:
        s3_client = get_s3_client()
        
        # Create temporary file
        temp_file = tempfile.NamedTemporaryFile(delete=False)
        temp_file_path = temp_file.name
        temp_file.close()
        
        # Download from S3
        success = s3_client.download_file(s3_path, temp_file_path)
        if not success:
            raise Exception(f"Failed to download file from S3: {s3_path}")
        
        return temp_file_path
    
    async def _load_s3_document(self, file_path: str, document: DocumentModel) -> List[Document]:
        file_extension = Path(document.title).suffix.lower()
        
        if file_extension not in self.supported_formats:
            # Fallback to text loader for unsupported formats
            loader_class = TextLoader
        else:
            loader_class = self.supported_formats[file_extension]
        
        logger.info(f"Loading S3 document using {loader_class.__name__}")
        
        try:
            if file_extension == '.json':
                loader = loader_class(file_path, jq_schema='.', text_content=False)
            else:
                loader = loader_class(file_path)
            
            documents = loader.load()
            
            # Add metadata
            for doc in documents:
                # Start with document metadata (includes user info)
                metadata_update = {
                    "source": document.title,
                    "doc_id": document.id,
                    "category": document.category,
                    "s3_path": document.s3_path,
                    "file_extension": file_extension,
                    **document.doc_metadata
                }
                
                # Override PDF metadata with actual user info if available
                if document.doc_metadata.get("uploaded_by_email"):
                    metadata_update["author"] = document.doc_metadata["uploaded_by_email"]
                    metadata_update["creator"] = document.doc_metadata["uploaded_by_email"]
                    metadata_update["uploader_role"] = document.doc_metadata.get("uploaded_by_role", "user")
                
                doc.metadata.update(metadata_update)
            
            return documents
            
        except Exception as e:
            logger.error(f"Error loading document {file_path}: {e}")
            raise
    
    async def _chunk_s3_documents(self, documents: List[Document], content_type: str) -> List[Document]:
        all_chunks = []
        
        for doc in documents:
            chunks = self.chunking_service.smart_chunk_by_content_type(
                text=doc.page_content,
                content_type=content_type,
                metadata=doc.metadata
            )
            all_chunks.extend(chunks)
        
        return all_chunks
    
    async def _delete_old_vectors(self, vector_ids: List[str]):
        if not vector_ids:
            return
        
        try:
            index = get_or_create_index()
            index.delete(ids=vector_ids)
            logger.info(f"Deleted {len(vector_ids)} old vectors from Pinecone")
        except Exception as e:
            logger.error(f"Error deleting old vectors: {e}")
            # Don't raise - this shouldn't stop the reindexing process
    
    async def _update_document_success(
        self, 
        db: Session, 
        document: DocumentModel, 
        chunks: List[Document], 
        vector_ids: List[str],
        content_type: str
    ):
        from datetime import datetime
        
        document.status = "indexed"
        document.indexed_at = datetime.utcnow()
        document.error_message = None
        document.total_chunks = len(chunks)
        document.vector_ids = vector_ids
        document.embedding_model = settings.OPENAI_EMBEDDING_MODEL
        document.chunking_strategy = "smart"
        
        # Update metadata
        document.doc_metadata.update({
            "processing_completed_at": datetime.utcnow().isoformat(),
            "content_type": content_type,
            "langchain_version": "modern",
            "total_characters": sum(len(chunk.page_content) for chunk in chunks),
            "avg_chunk_size": sum(len(chunk.page_content) for chunk in chunks) // len(chunks) if chunks else 0
        })
        
        db.add(document)
        db.commit()
    
    def _get_content_type_from_extension(self, file_extension: str) -> str:
        content_type_map = {
            '.pdf': 'pdf',
            '.md': 'markdown',
            '.html': 'html',
            '.txt': 'text',
            '.csv': 'structured',
            '.json': 'structured',
            '.docx': 'document',
            '.doc': 'document'
        }
        return content_type_map.get(file_extension, 'text')

    def _sanitize_metadata(self, metadata: Dict[str, Any]) -> Dict[str, Any]:
        sanitized: Dict[str, Any] = {}
        for key, value in metadata.items():
            if value is None:
                continue
            if isinstance(value, (str, int, float, bool)):
                sanitized[key] = value
            elif isinstance(value, list):
                sanitized[key] = [str(item) for item in value]
            elif isinstance(value, dict):
                sanitized[key] = json.dumps(value, ensure_ascii=False)
            else:
                sanitized[key] = str(value)
        return sanitized

# Global instance for reuse across the application
_ingest_service: Optional[LangChainIngestService] = None

def get_ingest_service() -> LangChainIngestService:
    global _ingest_service
    if _ingest_service is None:
        _ingest_service = LangChainIngestService()
    return _ingest_service
