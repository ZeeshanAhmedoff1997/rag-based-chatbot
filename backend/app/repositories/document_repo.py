from typing import List, Optional, Dict, Any
from sqlmodel import Session, select
from app.models.document import Document

class DocumentRepo:
    
    @staticmethod
    def create(
        db: Session,
        title: str,
        content: str,
        doc_type: str,
        source: str,
        doc_metadata: Optional[Dict[str, Any]] = None,
        company_id: Optional[str] = None
    ) -> Document:
        document = Document(
            title=title,
            content=content,
            doc_type=doc_type,
            source=source,
            doc_metadata=doc_metadata or {},
            company_id=company_id
        )
        db.add(document)
        db.commit()
        db.refresh(document)
        return document
    
    @staticmethod
    def get_by_id(db: Session, document_id: str) -> Optional[Document]:
        return db.get(Document, document_id)
    
    @staticmethod
    def list_by_company(db: Session, company_id: str, limit: int = 100) -> List[Document]:
        statement = select(Document).where(Document.company_id == company_id).limit(limit)
        return db.exec(statement).all()
    
    @staticmethod
    def list_all(db: Session, limit: int = 1000) -> List[Document]:
        statement = select(Document).limit(limit)
        return db.exec(statement).all()
    
    @staticmethod
    def delete(db: Session, document_id: str) -> bool:
        document = db.get(Document, document_id)
        if document:
            db.delete(document)
            db.commit()
            return True
        return False
    
    @staticmethod
    def update_metadata(db: Session, document_id: str, metadata: Dict[str, Any]) -> Optional[Document]:
        document = db.get(Document, document_id)
        if document:
            document.doc_metadata.update(metadata)
            db.add(document)
            db.commit()
            db.refresh(document)
            return document
        return None
