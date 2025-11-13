from app.models.company import Company
from sqlmodel import Session
def init_data(db: Session):
    if not db.query(Company).first():
        company = Company(name="Eloquent AI", domain="eloquentai.co")
        db.add(company)
        db.commit()
