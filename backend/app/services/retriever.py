import logging
from typing import Optional, Dict
from langchain_openai import OpenAIEmbeddings
from langchain_pinecone import PineconeVectorStore
from langchain_core.retrievers import BaseRetriever
from app.utils.pinecone_client import get_or_create_index
from app.core.config import settings

logger = logging.getLogger(__name__)

def get_langchain_retriever(top_k: int = 8, filters: Optional[Dict] = None) -> BaseRetriever:
    try:
        logger.info(f"Creating LangChain retriever (top_k={top_k}, filters={filters})")
        
        # Get Pinecone index
        index = get_or_create_index()
        
        # Initialize OpenAI embeddings
        embeddings = OpenAIEmbeddings(
            api_key=settings.OPENAI_API_KEY,
            model=settings.OPENAI_EMBEDDING_MODEL
        )
        
        # Create vector store with proper configuration
        vectorstore = PineconeVectorStore(
            index=index,
            embedding=embeddings,
            text_key="text",  # Field name for document text in metadata
            namespace=""  # Use default namespace
        )
        
        # Create search kwargs
        search_kwargs = {"k": min(top_k, 50)}  # Limit to reasonable maximum
        if filters:
            search_kwargs["filter"] = filters
        
        # Create retriever using built-in method
        retriever = vectorstore.as_retriever(
            search_type="similarity",
            search_kwargs=search_kwargs
        )
        
        logger.info("LangChain retriever created successfully")
        return retriever
        
    except Exception as e:
        logger.error(f"Failed to create LangChain retriever: {e}")
        raise