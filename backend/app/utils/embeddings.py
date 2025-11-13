import logging
from typing import List, Optional
from langchain_openai import OpenAIEmbeddings
from langchain_core.documents import Document
from app.core.config import settings

logger = logging.getLogger(__name__)

class LangChainEmbeddingService:
    
    def __init__(self):
        self.embeddings = OpenAIEmbeddings(
            api_key=settings.OPENAI_API_KEY,
            model=settings.OPENAI_EMBEDDING_MODEL,
            dimensions=settings.EMBEDDING_DIM,
            # Enterprise features
            max_retries=3,
            request_timeout=60.0,
            show_progress_bar=True,
            skip_empty=True
        )
        logger.info(f"Initialized LangChain embeddings with model: {settings.OPENAI_EMBEDDING_MODEL}")
    
    async def embed_texts(self, texts: List[str]) -> List[List[float]]:
        if not texts:
            logger.warning("Empty text list provided to embed_texts")
            return []
        
        # Filter out empty strings
        valid_texts = [text.strip() for text in texts if text and text.strip()]
        if not valid_texts:
            logger.warning("No valid texts after filtering empty strings")
            return []
        
        logger.info(f"Embedding {len(valid_texts)} texts using LangChain")
        
        try:
            # Use LangChain's async embedding method
            embeddings = await self.embeddings.aembed_documents(valid_texts)
            logger.info(f"Successfully embedded {len(embeddings)} texts")
            return embeddings
            
        except Exception as e:
            logger.error(f"LangChain embedding error: {e}")
            raise
    
    async def embed_query(self, query: str) -> List[float]:
        if not query or not query.strip():
            raise ValueError("Query cannot be empty")
        
        query = query.strip()
        logger.info(f"Embedding query: '{query[:50]}...'")
        
        try:
            embedding = await self.embeddings.aembed_query(query)
            logger.info("Successfully embedded query")
            return embedding
            
        except Exception as e:
            logger.error(f"LangChain query embedding error: {e}")
            raise
    
    def embed_documents_sync(self, documents: List[Document]) -> List[List[float]]:
        if not documents:
            return []
        
        texts = [doc.page_content for doc in documents]
        logger.info(f"Embedding {len(texts)} documents synchronously")
        
        try:
            embeddings = self.embeddings.embed_documents(texts)
            logger.info(f"Successfully embedded {len(embeddings)} documents")
            return embeddings
            
        except Exception as e:
            logger.error(f"Sync document embedding error: {e}")
            raise

# Global instance for reuse across the application
_embedding_service: Optional[LangChainEmbeddingService] = None

def get_embedding_service() -> LangChainEmbeddingService:
    global _embedding_service
    if _embedding_service is None:
        _embedding_service = LangChainEmbeddingService()
    return _embedding_service

# Backward compatibility functions
async def embed_texts(texts: List[str]) -> List[List[float]]:
    service = get_embedding_service()
    return await service.embed_texts(texts)

async def embed_query(query: str) -> List[float]:
    service = get_embedding_service()
    return await service.embed_query(query)
