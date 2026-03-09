# services/gastos_empleados.py
from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.gastos_empleados import GastosEmpleadosRepository
from schemas.gastos_empleados import GastosEmpleadosCreate, GastosEmpleadosResponse
from models.gastos_empleados import GastosEmpleadosDB

class GastosEmpleadosService:
    def __init__(self, db: Session):
        self.repo = GastosEmpleadosRepository(GastosEmpleadosDB, db)

    def _to_response(self, ge: GastosEmpleadosDB) -> GastosEmpleadosResponse:
        return GastosEmpleadosResponse(
            id=ge.id,
            id_empleado=ge.id_empleado,
            nombre_empleado=ge.empleado.nombre,
            monto=ge.monto,
            descripcion=ge.descripcion,
            arqueo=ge.arqueo,
            fecha_creacion=ge.fecha_creacion
        )

    def get_all(self, skip: int = 0, limit: int = 100):
        return [self._to_response(g) for g in self.repo.get_all(skip, limit)]

    def get_by_arqueo(self, arqueo_id: int):
        return [self._to_response(g) for g in self.repo.get_by_arqueo(arqueo_id)]

    def create(self, obj: GastosEmpleadosCreate):
        return self._to_response(self.repo.create(obj.model_dump()))

    def delete(self, id: int):
        if not self.repo.delete(id):
            raise HTTPException(status_code=404, detail="Gasto no encontrado")