# ==================== repositories/habitaciones_eliminadas.py ====================
from repositories.base import BaseRepository
from models.habitaciones_eliminadas import HabitacionesEliminadasDB
from sqlalchemy.orm import Session

class HabitacionesEliminadasRepository(BaseRepository[HabitacionesEliminadasDB]):
    
    def __init__(self, db: Session):
        # Inicializamos pasando el modelo y la sesión
        super().__init__(HabitacionesEliminadasDB, db)

    def get_by_arqueo(self, arqueo: int):
        """Obtener todas las habitaciones eliminadas por número de arqueo."""
        return self.db.query(self.model).filter(
            self.model.arqueo == arqueo
        ).all()

    def get_by_habitacion(self, id_habitacion: int):
        """Obtener registros por id de habitación."""
        return self.db.query(self.model).filter(
            self.model.id_habitacion == id_habitacion
        ).all()