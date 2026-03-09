# models/gastos_otros.py
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from config.database import Base
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class GastosOtrosDB(Base):
    __tablename__ = "gastos_otros"

    id = Column(Integer, primary_key=True, index=True)
    id_tipo_gasto = Column(Integer, ForeignKey("tipo_gasto.id"), nullable=False)
    monto = Column(Float, nullable=False)
    credito = Column(Float, default=0)
    descripcion = Column(String(255))
    arqueo = Column(Integer, nullable=False)
    fecha_creacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))

    tipo_gasto = relationship("TipoGastoDB", backref="gastos_otros")