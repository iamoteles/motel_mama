from fastapi import HTTPException
from sqlalchemy.orm import Session
from datetime import date, datetime, timedelta
from repositories.reserva import ReservaRepository
from repositories.tipo_habitacion_reserva import TipoHabitacionReservaRepository
from repositories.arqueo import ArqueoRepository
from schemas.reserva import ReservaCreate, ReservaUpdate
from models.reserva import ReservaDB
from models.tipo_habitacion_reserva import TipoHabitacionReservaDB


class ReservaService:
    def __init__(self, db: Session):
        self.repository      = ReservaRepository(ReservaDB, db)
        self.tipo_repository = TipoHabitacionReservaRepository(TipoHabitacionReservaDB, db)
        self.arqueo_repo     = ArqueoRepository(db)  # 🆕

    def _get_arqueo_actual(self) -> int:
        """🆕 Misma validación/consulta que usa VentaService al facturar una habitación."""
        arqueo_actual = self.arqueo_repo.get_current()
        if not arqueo_actual or not arqueo_actual.numero:
            raise HTTPException(
                status_code=400,
                detail="No hay un arqueo activo configurado"
            )
        return int(arqueo_actual.numero)

    def _validar_tipo(self, tipo_id: int):
        tipo = self.tipo_repository.get_by_id(tipo_id)
        if not tipo:
            raise HTTPException(status_code=404, detail=f"Tipo de habitación reserva {tipo_id} no encontrado")
        if tipo.activo == 0:
            raise HTTPException(status_code=400, detail="El tipo de habitación seleccionado no está activo")
        return tipo

    def get_all(self, skip=0, limit=100):
        return self.repository.get_all(skip, limit)

    def get_by_id(self, reserva_id: int):
        r = self.repository.get_by_id(reserva_id)
        if not r:
            raise HTTPException(status_code=404, detail="Reserva no encontrada")
        return r

    def get_by_estado(self, estado: str):
        return self.repository.get_by_estado(estado)

    def get_by_fecha(self, fecha: date):
        return self.repository.get_by_fecha(fecha)

    def search_by_cliente(self, texto: str):
        return self.repository.search_by_cliente(texto)

    def create(self, reserva: ReservaCreate):
        if not reserva.telefono or not reserva.telefono.strip():
            raise HTTPException(status_code=400, detail="El telefono es obligatorio para crear la reserva")
        self._validar_tipo(reserva.tipo_habitacion_reserva_id)

        data = reserva.model_dump()
        # 🆕 El arqueo se calcula en el servidor (igual que al facturar), no se confía
        # en el valor que venga del cliente aunque el frontend también lo envíe.
        data["arqueo"] = self._get_arqueo_actual()

        return self.repository.create(data)

    def update(self, reserva_id: int, reserva: ReservaUpdate):
        if reserva.tipo_habitacion_reserva_id:
            self._validar_tipo(reserva.tipo_habitacion_reserva_id)
        updated = self.repository.update(reserva_id, reserva.model_dump(exclude_unset=True))
        if not updated:
            raise HTTPException(status_code=404, detail="Reserva no encontrada")
        return updated

    def finalizar(self, reserva_id: int):
        return self.update(reserva_id, ReservaUpdate(estado="finalizada"))

    def get_reservas_proximas_por_tipo(self, tipo_habitacion_id: int, ahora=None, minutos_anticipacion: int = 60):
        ahora = ahora or datetime.utcnow()
        hasta = ahora + timedelta(minutes=minutos_anticipacion)
        return self.repository.get_reservas_activas_por_tipo_en_rango(tipo_habitacion_id, ahora, hasta)

    def get_total_valor_pagado_por_arqueo(self, arqueo: int):
        """
        🆕 Suma el valor_pagado de las reservas de un arqueo, desglosado por método de pago,
        para incluir en el cierre. Valida el arqueo solicitado (el que trae el frontend desde
        localStorage) contra el arqueo activo real en base de datos.
        """
        arqueo_activo = self._get_arqueo_actual()
        desglose = self.repository.get_desglose_valor_pagado_por_arqueo(arqueo)
        total = sum(desglose.values())
        return {
            "arqueo_consultado": arqueo,
            "arqueo_activo": arqueo_activo,
            "coincide_con_activo": arqueo == arqueo_activo,
            "total_valor_pagado": total,
            "efectivo": desglose.get("efectivo", 0),
            "transferencia": desglose.get("transferencia", 0),
            "datafono": desglose.get("datafono", 0),
            "web": desglose.get("pasarela", 0)  # 🆕 "pasarela" en BD = pago por página web
        }

    def delete(self, reserva_id: int):
        if not self.repository.delete(reserva_id):
            raise HTTPException(status_code=404, detail="Reserva no encontrada")
        return True