# RAG BASED AI Chatbot

A production-ready RAG (Retrieval-Augmented Generation) chatbot powered by LangChain, FastAPI, Next.js, and Pinecone. Features real-time streaming responses via WebSocket, document ingestion, and intelligent conversation management.

## 🚀 Features

- **Real-time Streaming Chat**: WebSocket-based streaming for ChatGPT-like experience
- **RAG Pipeline**: Document retrieval with LangChain and Pinecone vector database
- **Multi-format Document Support**: PDF, TXT, and more
- **Anonymous & Authenticated Users**: Seamless session management
- **Admin Dashboard**: Document upload and management
- **Conversation Memory**: Context-aware responses with chat history
- **Background Processing**: Celery workers for document ingestion / anonymous users clearning
- **S3 Storage**: AWS S3 integration for document storage
- **Modern UI**: Beautiful, responsive interface with Tailwind CSS

## 📋 Table of Contents

- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Backend Setup](#backend-setup)
- [Frontend Setup](#frontend-setup)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [Features & Usage](#features--usage)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Troubleshooting](#troubleshooting)

## 🏗️ Architecture

```
┌─────────────┐     WebSocket      ┌──────────────┐
│   Next.js   │ ←─────────────────→ │   FastAPI    │
│  Frontend   │                     │   Backend    │
└─────────────┘                     └──────────────┘
                                            │
                    ┌───────────────────────┼───────────────────────┐
                    │                       │                       │
              ┌─────▼─────┐         ┌──────▼──────┐        ┌──────▼──────┐
              │ PostgreSQL │         │   Pinecone  │        │   Celery    │
              │  Database  │         │   Vector DB │        │   Workers   │
              └────────────┘         └─────────────┘        └─────────────┘
                                            │
                                     ┌──────▼──────┐
                                     │   AWS S3    │
                                     │   Storage   │
                                     └─────────────┘
```

## ✅ Prerequisites

### Required

- **Python**: 3.11 or 3.12
- **Node.js**: 16.x or higher
- **PostgreSQL**: 14.x or higher
- **Redis**: 6.x or higher (for Celery)

### API Keys & Services

- **OpenAI API Key**: For LLM and embeddings
- **Pinecone API Key**: For vector database
- **AWS Credentials**: For S3 storage (optional, can use local storage)

## 🔧 Backend Setup

### 1. Navigate to Backend Directory

```bash
cd backend
```

### 2. Install Poetry (if not installed)

```bash
curl -sSL https://install.python-poetry.org | python3 -
```

### 3. Install Dependencies

```bash
poetry install
```

### 4. Set Up Environment Variables

Create a `.env` file in the `backend` directory:

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/eloquent_ai

# OpenAI
OPENAI_API_KEY=sk-your-openai-api-key
OPENAI_CHAT_MODEL=gpt-4o-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small

# Pinecone
PINECONE_API_KEY=your-pinecone-api-key
PINECONE_INDEX_NAME=eloquent-ai-rag
PINECONE_ENVIRONMENT=us-east-1

# AWS S3
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=us-east-1
S3_BUCKET_NAME=eloquent-ai-uploads

# Redis (for Celery)
REDIS_URL=redis://localhost:6379/0

# JWT
SECRET_KEY=your-super-secret-jwt-key-change-this-in-production
ACCESS_TOKEN_EXPIRE_MINUTES=30

# System Prompt
SYSTEM_PROMPT="You are a helpful AI assistant with access to company documents. Provide accurate, helpful responses based on the context provided."
```

### 5. Create PostgreSQL Database

```bash
createdb eloquent_ai
```

Or using psql:

```sql
CREATE DATABASE eloquent_ai;
```

### 6. Initialize Database

```bash
poetry run python -c "from app.db.session import engine; from app.db.base import SQLModel; SQLModel.metadata.create_all(engine)"
```

### 7. Create Admin User

```bash
poetry run python -c "from app.db.seed import create_admin_user_only; create_admin_user_only('admin', 'admin123')"
```

Default credentials:

- **Username**: `admin`
- **Password**: `admin123`
- **Email**: `admin@eloquentai.co`

### 8. Start Redis (for Celery)

```bash
# macOS
brew services start redis

# Linux
sudo systemctl start redis

# Or run directly
redis-server
```

### 9. Start Celery Worker

In a separate terminal:

```bash
cd backend
poetry run celery -A app.workers.celery_app worker --loglevel=info
```

### 10. Start Backend Server

```bash
poetry run uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Backend will be available at: `http://localhost:8000`

API Documentation: `http://localhost:8000/docs`

## 🎨 Frontend Setup

### 1. Navigate to Frontend Directory

```bash
cd frontend
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
# or
pnpm install
```

### 3. Set Up Environment Variables

Create a `.env.local` file in the `frontend` directory:

```bash
# API URL
NEXT_PUBLIC_API_URL=http://localhost:8000

# Optional: Analytics, etc.
# NEXT_PUBLIC_GA_ID=your-google-analytics-id
```

### 4. Start Development Server

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Frontend will be available at: `http://localhost:3000`

## 🌍 Environment Variables

### Backend Environment Variables

| Variable                      | Description                  | Required | Default                    |
| ----------------------------- | ---------------------------- | -------- | -------------------------- |
| `DATABASE_URL`                | PostgreSQL connection string | Yes      | -                          |
| `OPENAI_API_KEY`              | OpenAI API key               | Yes      | -                          |
| `OPENAI_CHAT_MODEL`           | OpenAI chat model            | No       | `gpt-4o-mini`              |
| `OPENAI_EMBEDDING_MODEL`      | OpenAI embedding model       | No       | `text-embedding-3-small`   |
| `PINECONE_API_KEY`            | Pinecone API key             | Yes      | -                          |
| `PINECONE_INDEX_NAME`         | Pinecone index name          | Yes      | -                          |
| `PINECONE_ENVIRONMENT`        | Pinecone environment         | Yes      | -                          |
| `AWS_ACCESS_KEY_ID`           | AWS access key               | Yes      | -                          |
| `AWS_SECRET_ACCESS_KEY`       | AWS secret key               | Yes      | -                          |
| `AWS_REGION`                  | AWS region                   | No       | `us-east-1`                |
| `S3_BUCKET_NAME`              | S3 bucket name               | Yes      | -                          |
| `REDIS_URL`                   | Redis connection URL         | Yes      | `redis://localhost:6379/0` |
| `SECRET_KEY`                  | JWT secret key               | Yes      | -                          |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT expiration time          | No       | `30`                       |
| `SYSTEM_PROMPT`               | System prompt for AI         | No       | Default prompt             |

### Frontend Environment Variables

| Variable              | Description     | Required | Default                 |
| --------------------- | --------------- | -------- | ----------------------- |
| `NEXT_PUBLIC_API_URL` | Backend API URL | Yes      | `http://localhost:8000` |

## 🚀 Running the Application

### Development Mode

1. **Start PostgreSQL** (if not running)
2. **Start Redis** (if not running)
3. **Start Backend**:
   ```bash
   cd backend
   poetry run uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
4. **Start Celery Worker** (in separate terminal):
   ```bash
   cd backend
   poetry run celery -A app.workers.celery_app worker --loglevel=info
   ```
5. **Start Frontend** (in separate terminal):
   ```bash
   cd frontend
   npm run dev
   ```

### Production Mode

#### Backend

```bash
cd backend
poetry run uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

#### Celery Worker

```bash
cd backend
poetry run celery -A app.workers.celery_app worker --loglevel=info --concurrency=4
```

#### Frontend

```bash
cd frontend
npm run build
npm run start
```

## 📚 Features & Usage

### 1. Anonymous Chat

- Open `http://localhost:3000`
- Start chatting immediately without login
- Sessions are automatically created and persisted

### 2. User Authentication

- Click "Login" to authenticate
- Anonymous sessions are merged with authenticated user
- Access chat history across devices

### 3. Admin Dashboard

- Login with admin credentials
- Access admin dashboard at `/admin`
- Upload documents (PDF, TXT, etc.)
- Monitor document processing status
- View uploaded documents

### 4. Document Upload & RAG

1. **Upload Document**:

   - Go to Admin Dashboard
   - Click "Upload Document"
   - Select file and provide metadata
   - Document is uploaded to S3

2. **Background Processing**:

   - Celery worker downloads from S3
   - Extracts text and metadata
   - Chunks document intelligently
   - Generates embeddings
   - Stores in Pinecone

3. **Query Documents**:
   - Chat interface retrieves relevant chunks
   - LangChain processes with context
   - Streams response in real-time

### 5. Real-time Streaming

- WebSocket connection for live responses
- Token-by-token streaming
- Typing indicators
- Smooth, ChatGPT-like experience

## 📁 Project Structure

```
eloquent-ai-chatbot/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── v1/
│   │   │   │   ├── auth.py          # Authentication endpoints
│   │   │   │   ├── chat.py          # Chat endpoints
│   │   │   │   ├── sessions.py      # Session management
│   │   │   │   ├── admin_inject.py  # Admin document upload
│   │   │   │   └── websocket.py     # WebSocket streaming
│   │   │   └── dep.py               # Dependencies
│   │   ├── core/
│   │   │   ├── config.py            # Configuration
│   │   │   └── security.py          # JWT & password hashing
│   │   ├── db/
│   │   │   ├── session.py           # Database session
│   │   │   ├── base.py              # Base models
│   │   │   └── seed.py              # Database seeding
│   │   ├── models/
│   │   │   ├── user.py              # User model
│   │   │   ├── session.py           # Chat session model
│   │   │   ├── message.py           # Message model
│   │   │   └── document.py          # Document model
│   │   ├── repositories/
│   │   │   ├── user_repo.py         # User data access
│   │   │   ├── session_repo.py      # Session data access
│   │   │   └── message_repo.py      # Message data access
│   │   ├── schemas/
│   │   │   ├── auth.py              # Auth schemas
│   │   │   ├── chat.py              # Chat schemas
│   │   │   └── ingest.py            # Ingest schemas
│   │   ├── services/
│   │   │   ├── auth_service.py      # Auth business logic
│   │   │   ├── chat_service.py      # Chat & streaming logic
│   │   │   ├── ingest_service.py    # Document ingestion
│   │   │   └── retriever.py         # LangChain retriever
│   │   ├── workers/
│   │   │   ├── celery_app.py        # Celery configuration
│   │   │   └── tasks.py             # Background tasks
│   │   └── main.py                  # FastAPI application
│   ├── pyproject.toml               # Poetry dependencies
│   └── .env                         # Environment variables
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx             # Home/Chat page
│   │   │   ├── admin/
│   │   │   │   └── page.tsx         # Admin dashboard
│   │   │   └── layout.tsx           # Root layout
│   │   ├── components/
│   │   │   ├── Auth/
│   │   │   │   └── LoginForm.tsx    # Login component
│   │   │   ├── Chat/
│   │   │   │   ├── ChatLayout.tsx   # Main chat layout
│   │   │   │   ├── ChatMessages.tsx # Message display
│   │   │   │   ├── ChatInput.tsx    # Message input
│   │   │   │   ├── ChatHeader.tsx   # Chat header
│   │   │   │   ├── ChatSidebar.tsx  # Session sidebar
│   │   │   │   └── TypingIndicator.tsx # Typing dots
│   │   │   ├── Admin/
│   │   │   │   └── AdminDocumentUpload.tsx # Upload UI
│   │   │   └── ui/                  # Reusable UI components
│   │   ├── hooks/
│   │   │   ├── useAuth.ts           # Auth hook
│   │   │   ├── useChat.ts           # Chat hook
│   │   │   ├── useWebSocket.ts      # WebSocket hook
│   │   │   └── useStreamingChat.ts  # Streaming hook
│   │   ├── providers/
│   │   │   ├── AuthProvider.tsx     # Auth context
│   │   │   └── QueryProvider.tsx    # React Query
│   │   ├── services/
│   │   │   └── api/
│   │   │       └── chatService.ts   # API client
│   │   ├── store/
│   │   │   └── authStore.ts         # Zustand store
│   │   └── types/
│   │       └── api.ts               # TypeScript types
│   ├── package.json                 # NPM dependencies
│   └── .env.local                   # Environment variables
│
└── README.md                        # This file
```

## 🛠️ Tech Stack

### Backend

- **FastAPI**: Modern Python web framework
- **SQLModel**: SQL database ORM with Pydantic
- **PostgreSQL**: Relational database
- **LangChain**: LLM orchestration framework
- **OpenAI**: GPT models and embeddings
- **Pinecone**: Vector database for embeddings
- **Celery**: Distributed task queue
- **Redis**: Message broker for Celery
- **AWS S3**: Object storage
- **Poetry**: Dependency management
- **PyPDF**: PDF parsing

### Frontend

- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe JavaScript
- **Tailwind CSS**: Utility-first CSS
- **React Query**: Data fetching & caching
- **Zustand**: State management
- **WebSocket**: Real-time communication
- **Lucide Icons**: Icon library

## 🐛 Troubleshooting

### Backend Issues

#### Database Connection Error

```bash
# Check PostgreSQL is running
pg_isready

# Check connection string in .env
DATABASE_URL=postgresql://user:password@localhost:5432/eloquent_ai
```

#### Celery Worker Not Processing

```bash
# Check Redis is running
redis-cli ping

# Restart Celery worker
poetry run celery -A app.workers.celery_app worker --loglevel=info
```

#### OpenAI API Error

```bash
# Verify API key
echo $OPENAI_API_KEY

# Check API key has credits
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

#### Pinecone Connection Error

```bash
# Verify Pinecone credentials
# Check index exists in Pinecone dashboard
# Ensure index dimensions match embedding model (1536 for text-embedding-3-small)
```

### Frontend Issues

#### WebSocket Connection Failed

- Ensure backend is running on `http://localhost:8000`
- Check `NEXT_PUBLIC_API_URL` in `.env.local`
- Verify no CORS issues in browser console

#### API Requests Failing

- Check backend is running
- Verify API URL is correct
- Check browser console for errors

#### Build Errors

```bash
# Clear cache and reinstall
rm -rf node_modules .next
npm install
npm run dev
```

### Common Issues

#### "Session not found" Error

- Database was reset - refresh page to create new session
- Clear browser localStorage and cookies

#### Documents Not Processing

- Check Celery worker logs
- Verify S3 credentials
- Ensure Pinecone index exists

#### Slow Responses

- Check OpenAI API rate limits
- Reduce `top_k` parameter (default: 8)
- Optimize Pinecone index

## 📝 API Documentation

Once the backend is running, visit:

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## 🔐 Security Notes

- Change default admin password immediately
- Use strong `SECRET_KEY` in production
- Enable HTTPS in production
- Implement rate limiting
- Sanitize user inputs
- Use environment variables for secrets

## 📄 License

MIT License - feel free to use this project for your own purposes.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues and questions, please open an issue on GitHub.

---

**Built by Zeeshan Ahmed with ❤️ using FastAPI, Next.js, and LangChain**
