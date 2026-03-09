from sqlalchemy import Column, Integer, Float, String, DateTime, ForeignKey
from datetime import datetime
from config.database import Base
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class CajaMenorDB(Base):
    __tablename__ = "caja_menor"

    id = Column(Integer, primary_key=True, index=True)
    monto = Column(Integer, nullable=False, default=0)
    descripcion = Column(String(255))
    arqueo = Column(Integer, nullable=False)
    fecha_creacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))