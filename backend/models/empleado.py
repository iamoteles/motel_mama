from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from config.database import Base
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class EmpleadoDB(Base):
    __tablename__ = "empleado"
    
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(50), nullable=False)
    direccion = Column(String(20), nullable=True)
    telefono = Column(String(20), nullable=True)
    fecha_creacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))
    fecha_actualizacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))
    activo = Column(Integer, default=1)