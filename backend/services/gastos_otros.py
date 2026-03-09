# services/gastos_otros.py
from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload
from repositories.gastos_otros import GastosOtrosRepository
from schemas.gastos_otros import GastosOtrosCreate, GastosOtrosResponse
from models.gastos_otros import GastosOtrosDB
from typing import Optional
from datetime import date

class GastosOtrosService:
    def __init__(self, db: Session):
        self.repo = GastosOtrosRepository(GastosOtrosDB, db)
        self.db = db  # <-- faltaba esta línea

    def _to_response(self, go: GastosOtrosDB) -> GastosOtrosResponse:
        return GastosOtrosResponse(
            id=go.id,
            id_tipo_gasto=go.id_tipo_gasto,
            nombre_tipo_gasto=go.tipo_gasto.nombre,
            monto=go.monto,
            credito=go.credito,
            descripcion=go.descripcion,
            arqueo=go.arqueo,
            fecha_creacion=go.fecha_creacion
        )

    def get_all(self, skip: int = 0, limit: int = 100):
        return [self._to_response(g) for g in self.repo.get_all(skip, limit)]

    def get_by_arqueo(self, arqueo_id: int):
        return [self._to_response(g) for g in self.repo.get_by_arqueo(arqueo_id)]

    def create(self, obj: GastosOtrosCreate):
        return self._to_response(self.repo.create(obj.model_dump()))

    def delete(self, id: int):
        if not self.repo.delete(id):
            raise HTTPException(status_code=404, detail="Gasto no encontrado")

    def filtrar_gastos(self,
                fecha_desde: Optional[date],
                fecha_hasta: Optional[date],
                id_tipo_gasto: Optional[int],
                skip: int,
                limit: int):
        query = self.db.query(GastosOtrosDB).options(joinedload(GastosOtrosDB.tipo_gasto))

        if fecha_desde:
            query = query.filter(GastosOtrosDB.fecha_creacion >= fecha_desde)
        if fecha_hasta:
            query = query.filter(GastosOtrosDB.fecha_creacion <= fecha_hasta)
        if id_tipo_gasto:
            query = query.filter(GastosOtrosDB.id_tipo_gasto == id_tipo_gasto)

        total = query.count()
        items = query.offset(skip).limit(limit).all()
        return [self._to_response(g) for g in items], total