from sqlalchemy import Column, Integer, DateTime, SmallInteger
from sqlalchemy.sql import func
from config.database import Base
from datetime import datetime
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class ArqueoCierroDB(Base):
    __tablename__ = "arqueo_cierre"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    ventas = Column(Integer, nullable=False, default=0)
    ventas_efectivo = Column(Integer, nullable=False, default=0)
    ventas_nequi = Column(Integer, nullable=False, default=0)
    ventas_datafono = Column(Integer, nullable=False, default=0)
    venta_total = Column(Integer, nullable=False, default=0)
    ingreso_caja = Column(Integer, nullable=False, default=0)
    patio = Column(Integer, nullable=False, default=0)
    reservas = Column(Integer, nullable=False, default=0)
    reservas_efectivo = Column(Integer, nullable=False, default=0)
    reservas_transferencia = Column(Integer, nullable=False, default=0)
    reservas_datafono = Column(Integer, nullable=False, default=0)
    reservas_web = Column(Integer, nullable=False, default=0)  # pago por pasarela/página web
    egreso_proveedor = Column(Integer, nullable=False, default=0)  # ✅ sin "s"
    egreso_empleado = Column(Integer, nullable=False, default=0)   # ✅ sin "s"
    egreso_otros = Column(Integer, nullable=False, default=0)
    egreso_total = Column(Integer, nullable=False, default=0)
    creditos = Column(Integer, nullable=False, default=0)
    sub_total = Column(Integer, nullable=False, default=0)
    cuadre_manual = Column(Integer, nullable=False, default=0)
    descuadre = Column(SmallInteger, nullable=False, default=0)
    arqueo = Column(Integer, nullable=False, index=True)
    fecha_creacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))