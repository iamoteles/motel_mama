# ==================== repositories/habitacion.py ====================
from repositories.base import BaseRepository
from models.habitacion import HabitacionDB
from models.tipo_habitacion import TipoHabitacionDB
from sqlalchemy.orm import Session, joinedload

class HabitacionRepository(BaseRepository[HabitacionDB]):
    
    def __init__(self, model, db: Session):
        # Sobrescribimos __init__ para no tener que pasar el modelo cada vez
        super().__init__(model, db)

    def get_all(self, skip: int = 0, limit: int = 100):
        """Obtener todas las habitaciones con su tipo de habitación precargado."""
        return self.db.query(self.model).options(
            joinedload(self.model.tipo_habitacion)
        ).offset(skip).limit(limit).all()

    def get_by_id(self, id: int):
        """Obtener una habitación por ID con su tipo de habitación precargado."""
        return self.db.query(self.model).options(
            joinedload(self.model.tipo_habitacion)
        ).filter(self.model.id == id).first()
        
    def get_by_nombre(self, nombre: str):
        """Buscar habitación por nombre exacto."""
        return self.db.query(self.model).filter(self.model.nombre == nombre).first()

    def get_activos(self):
        """Obtener solo habitaciones activas con su tipo de habitación precargado."""
        return self.db.query(self.model).options(
            joinedload(self.model.tipo_habitacion)
        ).filter(self.model.activo == 1).all()