from pinecone import Pinecone, ServerlessSpec
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)

def get_or_create_index():
    if not settings.PINECONE_API_KEY:
        raise ValueError("PINECONE_API_KEY is not configured. Please set it in your .env file.")
    
    try:
        # Initialize Pinecone client (v7.x syntax)
        pc = Pinecone(api_key=settings.PINECONE_API_KEY)
        
        index_name = settings.PINECONE_INDEX_NAME
        dimension = settings.EMBEDDING_DIM
        
        logger.info(f"Connecting to Pinecone with index: {index_name}")
        
        # Check if index exists
        existing_indexes = pc.list_indexes()
        existing_names = [idx.name for idx in existing_indexes]
        
        if index_name not in existing_names:
            logger.info(f"Creating new Pinecone index: {index_name} with dimension {dimension}")
            pc.create_index(
                name=index_name,
                dimension=dimension,
                metric="cosine",
                spec=ServerlessSpec(
                    cloud="aws",
                    region="us-east-1"
                )
            )
            logger.info(f"Successfully created index: {index_name}")
        else:
            logger.info(f"Index {index_name} already exists")
        
        # Connect to the index
        index = pc.Index(index_name)
        
        # Get index stats to verify connection
        stats = index.describe_index_stats()
        logger.info(f"Index stats: {stats}")
        
        return index
        
    except Exception as e:
        logger.error(f"Failed to connect to Pinecone: {str(e)}")
        raise


def test_pinecone_connection():
    result = {
        "status": "failed",
        "details": {},
        "errors": []
    }
    
    try:
        if not settings.PINECONE_API_KEY:
            result["errors"].append("PINECONE_API_KEY not configured")
            result["details"]["api_key_status"] = "missing"
            return result
        
        result["details"]["api_key_status"] = "configured"
        result["details"]["pinecone_version"] = "7.3.0"
        
        # Test connection (v7.x syntax)
        pc = Pinecone(api_key=settings.PINECONE_API_KEY)
        result["details"]["connection_status"] = "success"
        
        # List existing indexes
        indexes = pc.list_indexes()
        result["details"]["existing_indexes"] = [idx.name for idx in indexes]
        
        # Test index creation/access
        index = get_or_create_index()
        result["details"]["index_name"] = settings.PINECONE_INDEX_NAME
        result["details"]["index_dimension"] = settings.EMBEDDING_DIM
        
        # Get index stats
        stats = index.describe_index_stats()
        result["details"]["index_stats"] = stats
        
        result["status"] = "success"
        
    except ValueError as e:
        result["errors"].append(f"Configuration error: {str(e)}")
    except Exception as e:
        result["errors"].append(f"Pinecone error: {str(e)}")
    
    return result


def get_index():
    return get_or_create_index()
