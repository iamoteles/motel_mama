from sqlalchemy.orm import Session
from sqlalchemy import delete

class HabitacionProductoTempRepository:
    def __init__(self, db: Session):
        self.db = db
        from models.habitacion_producto_temp import HabitacionProductoTempDB
        self.model = HabitacionProductoTempDB
    
    def get_by_habitacion(self, id_habitacion: int):
        """Obtener productos temporales de una habitación"""
        return self.db.query(self.model).filter(
            self.model.id_habitacion == id_habitacion
        ).all()
    
    def delete_by_habitacion(self, id_habitacion: int):
        """Eliminar todos los productos temporales de una habitación"""
        stmt = delete(self.model).where(self.model.id_habitacion == id_habitacion)
        result = self.db.execute(stmt)
        return result.rowcount
    
    def upsert_producto(self, id_habitacion: int, product_code: str, data: dict):
        """Insertar o actualizar producto temporal"""
        existing = self.db.query(self.model).filter(
            self.model.id_habitacion == id_habitacion,
            self.model.product_code == product_code
        ).first()
        
        if existing:
            for key, value in data.items():
                setattr(existing, key, value)
            self.db.commit()
            self.db.refresh(existing)
            return existing
        else:
            new_producto = self.model(
                id_habitacion=id_habitacion,
                product_code=product_code,
                **data
            )
            self.db.add(new_producto)
            self.db.commit()
            self.db.refresh(new_producto)
            return new_producto