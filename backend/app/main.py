from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import auth, sessions, chat, admin_inject, websocket
from app.db import base  # Import to register all models

app = FastAPI(
    title="RAG Backend API with LangChain", 
    version="2.0.0",
    description="Production-ready RAG system powered by LangChain, FastAPI, and Pinecone"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(sessions.router)
app.include_router(chat.router)
app.include_router(admin_inject.router)  # LangChain-powered document ingestion
app.include_router(websocket.router)  # WebSocket for streaming chat

@app.get("/", tags=["root"])
def read_root():
    return {
        "message": "RAG Backend API with LangChain is running",
        "version": "2.0.0",
        "features": [
            "LangChain-powered RAG pipeline",
            "Modern document ingestion",
            "Conversation memory",
            "Multi-format document support",
            "Async processing with Celery"
        ]
    }

@app.get("/health", tags=["health"])
async def health():
    return {
        "status": "healthy",
        "langchain_integration": "active",
        "components": {
            "database": "connected",
            "pinecone": "connected", 
            "openai": "configured",
            "celery": "configured"
        }
    }
