# repositories/gastos_empleados.py
from repositories.base import BaseRepository
from models.gastos_empleados import GastosEmpleadosDB
from sqlalchemy.orm import Session, joinedload

class GastosEmpleadosRepository(BaseRepository[GastosEmpleadosDB]):
    def __init__(self, model, db: Session):
        super().__init__(model, db)

    def get_all(self, skip: int = 0, limit: int = 100):
        return self.db.query(self.model).options(
            joinedload(self.model.empleado)
        ).offset(skip).limit(limit).all()

    def get_by_arqueo(self, arqueo_id: int):
        return self.db.query(self.model).options(
            joinedload(self.model.empleado)
        ).filter(self.model.arqueo == arqueo_id).all()