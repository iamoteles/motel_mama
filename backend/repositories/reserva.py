from repositories.base import BaseRepository
from models.reserva import ReservaDB
from datetime import datetime, date
from sqlalchemy import func, cast, Numeric
from sqlalchemy.orm import joinedload
from models.tipo_habitacion_reserva import TipoHabitacionReservaDB


class ReservaRepository(BaseRepository[ReservaDB]):

    def get_all(self, skip: int = 0, limit: int = 100):
        return (
            self.db.query(ReservaDB)
            .options(joinedload(ReservaDB.tipo_habitacion_reserva).joinedload(TipoHabitacionReservaDB.tipo_habitacion))
            .order_by(ReservaDB.fecha_entrada.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    def get_by_estado(self, estado: str):
        return self.db.query(ReservaDB).filter(ReservaDB.estado == estado).all()

    def get_by_fecha(self, fecha: date):
        inicio = datetime.combine(fecha, datetime.min.time())
        fin    = datetime.combine(fecha, datetime.max.time())
        return (
            self.db.query(ReservaDB)
            .filter(ReservaDB.fecha_entrada.between(inicio, fin))
            .all()
        )

    def search_by_cliente(self, texto: str):
        return (
            self.db.query(ReservaDB)
            .filter(ReservaDB.nombre_cliente.like(f"%{texto}%"))
            .all()
        )

    def get_reservas_activas_por_tipo_en_rango(self, tipo_habitacion_id: int, inicio: datetime, fin: datetime):
        return (
            self.db.query(ReservaDB)
            .join(TipoHabitacionReservaDB, ReservaDB.tipo_habitacion_reserva_id == TipoHabitacionReservaDB.id)
            .filter(TipoHabitacionReservaDB.tipo_habitacion_id == tipo_habitacion_id)
            # 🔧 Solo reservas que AÚN NO han sido ingresadas cuentan como "próximas".
            # Antes incluía también "en_uso", por lo que una reserva ya ingresada
            # seguía apareciendo en el modal para otra habitación del mismo tipo.
            .filter(ReservaDB.estado == "reservada")
            .filter(ReservaDB.fecha_entrada.between(inicio, fin))
            .order_by(ReservaDB.fecha_entrada.asc())
            .all()
        )

    def get_total_valor_pagado_por_arqueo(self, arqueo: int) -> float:
        """🆕 Suma valor_pagado (guardado como String) de todas las reservas de un arqueo."""
        total = (
            self.db.query(func.coalesce(func.sum(cast(ReservaDB.valor_pagado, Numeric(12, 2))), 0))
            .filter(ReservaDB.arqueo == arqueo)
            .scalar()
        )
        return float(total or 0)

    def get_desglose_valor_pagado_por_arqueo(self, arqueo: int) -> dict:
        """🆕 Suma valor_pagado agrupado por metodo_pago (efectivo, transferencia, datafono, pasarela/web)."""
        filas = (
            self.db.query(
                ReservaDB.metodo_pago,
                func.coalesce(func.sum(cast(ReservaDB.valor_pagado, Numeric(12, 2))), 0).label("total")
            )
            .filter(ReservaDB.arqueo == arqueo)
            .group_by(ReservaDB.metodo_pago)
            .all()
        )
        desglose = {"efectivo": 0.0, "transferencia": 0.0, "datafono": 0.0, "pasarela": 0.0, "sin_pago": 0.0}
        for metodo, total in filas:
            desglose[metodo] = float(total or 0)
        return desglose