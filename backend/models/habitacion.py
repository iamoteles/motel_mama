# ==================== models/habitacion.py ====================
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from config.database import Base
from .tipo_habitacion import TipoHabitacionDB # Importar el modelo relacionado
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class HabitacionDB(Base):
    __tablename__ = "habitacion"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(50), nullable=False, index=True, unique=True)
    id_tipo_habitacion = Column(Integer, ForeignKey("tipo_habitacion.id"), nullable=False)
    fecha_creacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))
    fecha_actualizacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))
    activo = Column(Integer, default=1)
    
    # Relación para facilitar el acceso al objeto TipoHabitacion
    tipo_habitacion = relationship("TipoHabitacionDB")