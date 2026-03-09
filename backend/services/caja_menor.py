from sqlalchemy import func
from sqlalchemy.orm import Session
from fastapi import HTTPException
from repositories.caja_menor import CajaMenorRepository
from schemas.caja_menor import CajaMenorCreate, CajaMenorUpdate
from models.caja_menor import CajaMenorDB
from datetime import date


class CajaMenorService:
    def __init__(self, db: Session):
        self.repository = CajaMenorRepository(CajaMenorDB, db)

    def get_all(self, skip: int = 0, limit: int = 100):
        return self.repository.get_all(skip, limit)

    def get_by_id(self, caja_id: int):
        caja = self.repository.get_by_id(caja_id)
        if not caja:
            raise HTTPException(status_code=404, detail="Caja menor no encontrada")
        return caja

    def get_total(self, arqueo_id: int) -> float:
        total = self.repository.db.query(func.coalesce(func.sum(CajaMenorDB.monto), 0)).filter(CajaMenorDB.arqueo == arqueo_id).scalar()
        return float(total)
    
    def get_all_by_arqueo(self, arqueo_id: int):
        return (
            self.repository.db.query(CajaMenorDB)
            .filter(CajaMenorDB.arqueo == arqueo_id)
            .all()
        )
    
    def get_by_fecha(self, arqueo_id: int, fecha_desde: date, fecha_hasta: date):
        return (
            self.repository.db.query(CajaMenorDB)
            .filter(
                CajaMenorDB.arqueo == arqueo_id,
                CajaMenorDB.fecha_creacion >= fecha_desde,
                CajaMenorDB.fecha_creacion <= fecha_hasta
            )
            .all()
        )

    def create(self, caja: CajaMenorCreate):
        return self.repository.create(caja.model_dump())
    
    def update(self, caja_id: int, caja: CajaMenorUpdate):
        updated = self.repository.update(caja_id, caja.model_dump(exclude_unset=True))
        if not updated:
            raise HTTPException(status_code=404, detail="Caja menor no encontrada")
        return updated

    def delete(self, caja_id: int):
        if not self.repository.delete(caja_id):
            raise HTTPException(status_code=404, detail="Caja menor no encontrada")
        return True