from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from config.database import Base
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class ProductoDB(Base):
    __tablename__ = "productos"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(50), nullable=False, index=True)
    precio = Column(String(8), nullable=False)
    iva = Column(Integer, default=0)
    cantidad = Column(Integer, default=0)
    stock = Column(Integer, default=0)
    fecha_creacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))
    fecha_actualizacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))
    activo = Column(Integer, default=1)