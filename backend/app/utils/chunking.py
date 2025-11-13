import logging
from typing import List, Dict, Any, Optional
from langchain_core.documents import Document
from langchain_text_splitters import (
    RecursiveCharacterTextSplitter,
    TokenTextSplitter,
    CharacterTextSplitter,
    MarkdownHeaderTextSplitter
)
from app.core.config import settings

logger = logging.getLogger(__name__)

class LangChainChunkingService:
    
    def __init__(self):
        # Default recursive splitter - best for most documents
        self.recursive_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len,
            separators=["\n\n", "\n", " ", ""],
            keep_separator=True
        )
        
        # Token-based splitter for precise token control
        self.token_splitter = TokenTextSplitter(
            chunk_size=800,
            chunk_overlap=100,
            model_name=settings.OPENAI_EMBEDDING_MODEL
        )
        
        # Character splitter for simple splitting
        self.char_splitter = CharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            separator="\n\n"
        )
        
        # Markdown splitter for structured documents
        self.markdown_splitter = MarkdownHeaderTextSplitter(
            headers_to_split_on=[
                ("#", "Header 1"),
                ("##", "Header 2"),
                ("###", "Header 3"),
            ]
        )
        
        logger.info("Initialized LangChain chunking service with multiple splitters")
    
    def chunk_text(
        self, 
        text: str, 
        metadata: Optional[Dict[str, Any]] = None,
        strategy: str = "recursive",
        chunk_size: Optional[int] = None,
        chunk_overlap: Optional[int] = None
    ) -> List[Document]:
        if not text or not text.strip():
            raise ValueError("Text cannot be empty")
        
        text = text.strip()
        metadata = metadata or {}
        
        logger.info(f"Chunking text ({len(text)} chars) using {strategy} strategy")
        
        try:
            # Select splitter based on strategy
            if strategy == "recursive":
                splitter = self._get_recursive_splitter(chunk_size, chunk_overlap)
            elif strategy == "token":
                splitter = self._get_token_splitter(chunk_size, chunk_overlap)
            elif strategy == "character":
                splitter = self._get_character_splitter(chunk_size, chunk_overlap)
            elif strategy == "markdown":
                splitter = self.markdown_splitter
            else:
                raise ValueError(f"Unknown chunking strategy: {strategy}")
            
            # Create initial document
            doc = Document(page_content=text, metadata=metadata)
            
            # Split the document
            if strategy == "markdown":
                # Markdown splitter works differently
                chunks = splitter.split_text(text)
                documents = [Document(page_content=chunk, metadata=metadata) for chunk in chunks]
            else:
                documents = splitter.split_documents([doc])
            
            # Add chunk metadata
            for i, chunk_doc in enumerate(documents):
                chunk_doc.metadata.update({
                    "chunk_index": i,
                    "total_chunks": len(documents),
                    "chunk_size": len(chunk_doc.page_content),
                    "chunking_strategy": strategy
                })
            
            logger.info(f"Successfully created {len(documents)} chunks using {strategy}")
            return documents
            
        except Exception as e:
            logger.error(f"Error chunking text with {strategy}: {e}")
            raise
    
    def chunk_documents(
        self,
        documents: List[Document],
        strategy: str = "recursive",
        chunk_size: Optional[int] = None,
        chunk_overlap: Optional[int] = None
    ) -> List[Document]:
        if not documents:
            return []
        
        logger.info(f"Chunking {len(documents)} documents using {strategy}")
        
        all_chunks = []
        for doc_idx, doc in enumerate(documents):
            try:
                # Add document index to metadata
                doc_metadata = doc.metadata.copy()
                doc_metadata["source_document_index"] = doc_idx
                
                chunks = self.chunk_text(
                    text=doc.page_content,
                    metadata=doc_metadata,
                    strategy=strategy,
                    chunk_size=chunk_size,
                    chunk_overlap=chunk_overlap
                )
                all_chunks.extend(chunks)
                
            except Exception as e:
                logger.error(f"Error chunking document {doc_idx}: {e}")
                continue
        
        logger.info(f"Successfully chunked into {len(all_chunks)} total chunks")
        return all_chunks
    
    def smart_chunk_by_content_type(
        self,
        text: str,
        content_type: str,
        metadata: Optional[Dict[str, Any]] = None
    ) -> List[Document]:
        metadata = metadata or {}
        metadata["content_type"] = content_type
        
        # Choose strategy based on content type
        if content_type in ["markdown", "md"]:
            strategy = "markdown"
            chunk_size = 1200
            chunk_overlap = 150
        elif content_type in ["code", "python", "javascript", "sql"]:
            strategy = "recursive"
            chunk_size = 800
            chunk_overlap = 100
        elif content_type in ["legal", "contract"]:
            strategy = "recursive"
            chunk_size = 1500
            chunk_overlap = 300
        elif content_type in ["financial", "report"]:
            strategy = "recursive"
            chunk_size = 1200
            chunk_overlap = 200
        else:
            # Default for PDFs and general text
            strategy = "recursive"
            chunk_size = 1000
            chunk_overlap = 200
        
        logger.info(f"Using {strategy} strategy for {content_type} content")
        
        return self.chunk_text(
            text=text,
            metadata=metadata,
            strategy=strategy,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap
        )
    
    def _get_recursive_splitter(self, chunk_size: Optional[int], chunk_overlap: Optional[int]):
        if chunk_size or chunk_overlap:
            return RecursiveCharacterTextSplitter(
                chunk_size=chunk_size or 1000,
                chunk_overlap=chunk_overlap or 200,
                length_function=len,
                separators=["\n\n", "\n", " ", ""],
                keep_separator=True
            )
        return self.recursive_splitter
    
    def _get_token_splitter(self, chunk_size: Optional[int], chunk_overlap: Optional[int]):
        if chunk_size or chunk_overlap:
            return TokenTextSplitter(
                chunk_size=chunk_size or 800,
                chunk_overlap=chunk_overlap or 100,
                model_name=settings.OPENAI_EMBEDDING_MODEL
            )
        return self.token_splitter
    
    def _get_character_splitter(self, chunk_size: Optional[int], chunk_overlap: Optional[int]):
        if chunk_size or chunk_overlap:
            return CharacterTextSplitter(
                chunk_size=chunk_size or 1000,
                chunk_overlap=chunk_overlap or 200,
                separator="\n\n"
            )
        return self.char_splitter

# Global instance for reuse across the application
_chunking_service: Optional[LangChainChunkingService] = None

def get_chunking_service() -> LangChainChunkingService:
    global _chunking_service
    if _chunking_service is None:
        _chunking_service = LangChainChunkingService()
    return _chunking_service

# Convenience functions
def chunk_text(text: str, metadata: Optional[Dict[str, Any]] = None, strategy: str = "recursive") -> List[Document]:
    service = get_chunking_service()
    return service.chunk_text(text, metadata, strategy)

def smart_chunk(text: str, content_type: str, metadata: Optional[Dict[str, Any]] = None) -> List[Document]:
    service = get_chunking_service()
    return service.smart_chunk_by_content_type(text, content_type, metadata)
