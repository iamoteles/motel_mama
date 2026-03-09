# ==================== repositories/tipo_habitacion.py ====================
from repositories.base import BaseRepository
from models.tipo_habitacion import TipoHabitacionDB

class TipoHabitacionRepository(BaseRepository[TipoHabitacionDB]):
    def get_activos(self):
        """Obtener solo tipos de habitación activos"""
        return self.db.query(TipoHabitacionDB).filter(TipoHabitacionDB.activo == 1).all()
    
    def get_by_nombre(self, nombre: str):
        """Buscar tipo de habitación por nombre"""
        return self.db.query(TipoHabitacionDB).filter(TipoHabitacionDB.nombre == nombre).first()
    
    def search_by_nombre(self, nombre: str):
        """Buscar tipos de habitación que contengan el nombre"""
        return self.db.query(TipoHabitacionDB).filter(
            TipoHabitacionDB.nombre.like(f"%{nombre}%")
        ).all()

