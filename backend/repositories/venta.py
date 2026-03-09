from sqlalchemy.orm import Session
from datetime import datetime

class VentaRepository:
    def __init__(self, db: Session):
        self.db = db
        from models.venta import VentaDB
        self.model = VentaDB
    
    def get_by_invoice(self, invoice_number: int):
        """Obtener venta por número de factura"""
        return self.db.query(self.model).filter(
            self.model.invoice_number == invoice_number
        ).first()
    
    def get_by_date_range(self, fecha_inicio: datetime, fecha_fin: datetime):
        """Obtener ventas por rango de fechas"""
        return self.db.query(self.model).filter(
            self.model.created_at >= fecha_inicio,
            self.model.created_at <= fecha_fin
        ).all()
    
    def get_by_id(self, id: int):
        """Obtener por ID"""
        return self.db.query(self.model).filter(self.model.id == id).first()
    
    def get_all(self, skip: int = 0, limit: int = 100):
        """Obtener todos"""
        return self.db.query(self.model).offset(skip).limit(limit).all()
    
    def get_by_arqueo(self, arqueo: int):
        """Obtener ventas por número de arqueo, ordenadas por ID"""
        return self.db.query(self.model).filter(
            self.model.arqueo == arqueo
        ).order_by(self.model.id.desc()).all()
    
    def create(self, data: dict):
        """Crear nuevo"""
        nuevo = self.model(**data)
        self.db.add(nuevo)
        self.db.commit()
        self.db.refresh(nuevo)
        return nuevo