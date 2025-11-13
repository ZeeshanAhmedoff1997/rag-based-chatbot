from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = Field(..., description="Database connection URL")
    
    # Auth
    SECRET_KEY: str = Field(..., description="JWT secret key")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60 * 24, description="Access token expiration in minutes")
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(default=7, description="Refresh token expiration in days")
    JWT_ALGORITHM: str = Field(default="HS256", description="JWT algorithm")
    
    # Optional fields with defaults
    REDIS_URL: str = Field(default="redis://localhost:6379/0", description="Redis URL")
    CELERY_BROKER_URL: str = Field(default="redis://localhost:6379/1", description="Celery broker URL")
    CELERY_RESULT_BACKEND: str = Field(default="redis://localhost:6379/2", description="Celery result backend URL")
    OPENAI_API_KEY: str = Field(default="", description="OpenAI API key")
    PINECONE_API_KEY: str = Field(default="", description="Pinecone API key")
    PINECONE_ENV: str = Field(default="", description="Pinecone environment")
    PINECONE_INDEX_NAME: str = Field(default="rag-chatbot-index", description="Pinecone index name")
    EMBEDDING_DIM: int = Field(default=1536, description="Embedding dimension (1536 for text-embedding-3-small)")
    
    # OpenAI Models
    OPENAI_EMBEDDING_MODEL: str = Field(default="text-embedding-3-small", description="OpenAI embedding model")
    OPENAI_CHAT_MODEL: str = Field(default="gpt-4o-mini", description="OpenAI chat model")
    
    # System Prompt
    SYSTEM_PROMPT: str = Field(
        default="You are an AI assistant for a fintech company. Use the retrieved context to answer questions accurately and concisely. Always cite your sources when referencing specific information.",
        description="System prompt for the chat assistant"
    )
    
    # AWS S3 Configuration
    AWS_REGION: str = Field(default="us-east-1", description="AWS region")
    AWS_ACCESS_KEY_ID: str = Field(default="", description="AWS access key ID")
    AWS_SECRET_ACCESS_KEY: str = Field(default="", description="AWS secret access key")
    S3_BUCKET_NAME: str = Field(default="", description="S3 bucket name for document storage")
    
    # File Upload Limits
    MAX_FILE_SIZE_MB: int = Field(default=100, description="Maximum file size in MB")
    ALLOWED_FILE_TYPES: list = Field(
        default=["pdf", "txt", "csv", "json", "md", "html", "docx", "doc"],
        description="Allowed file extensions for upload"
    )

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
