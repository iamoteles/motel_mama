from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.tipo_habitacion_reserva import TipoHabitacionReservaRepository
from schemas.tipo_habitacion_reserva import TipoHabitacionReservaCreate, TipoHabitacionReservaUpdate
from models.tipo_habitacion_reserva import TipoHabitacionReservaDB
from models.tipo_habitacion import TipoHabitacionDB  # modelo existente


class TipoHabitacionReservaService:
    def __init__(self, db: Session):
        self.repository = TipoHabitacionReservaRepository(TipoHabitacionReservaDB, db)
        self.db = db

    def _validar_tipo_habitacion(self, tipo_habitacion_id: int):
        tipo = self.db.query(TipoHabitacionDB).filter(
            TipoHabitacionDB.id == tipo_habitacion_id
        ).first()
        if not tipo:
            raise HTTPException(
                status_code=404,
                detail=f"tipo_habitacion con id {tipo_habitacion_id} no encontrado"
            )
        return tipo

    def get_all(self, skip: int = 0, limit: int = 1000):
        return self.repository.get_all(skip, limit)

    def get_activos(self):
        return self.repository.get_activos()

    def get_by_id(self, tipo_id: int):
        tipo = self.repository.get_by_id(tipo_id)
        if not tipo:
            raise HTTPException(status_code=404, detail="Tipo de habitación reserva no encontrado")
        return tipo

    def create(self, tipo: TipoHabitacionReservaCreate):
        self._validar_tipo_habitacion(tipo.tipo_habitacion_id)
        return self.repository.create(tipo.model_dump())

    def update(self, tipo_id: int, tipo: TipoHabitacionReservaUpdate):
        if tipo.tipo_habitacion_id:
            self._validar_tipo_habitacion(tipo.tipo_habitacion_id)
        updated = self.repository.update(tipo_id, tipo.model_dump(exclude_unset=True))
        if not updated:
            raise HTTPException(status_code=404, detail="Tipo de habitación reserva no encontrado")
        return updated

    def delete(self, tipo_id: int):
        if not self.repository.delete(tipo_id):
            raise HTTPException(status_code=404, detail="Tipo de habitación reserva no encontrado")
        return True

    def soft_delete(self, tipo_id: int):
        return self.update(tipo_id, TipoHabitacionReservaUpdate(activo=0))