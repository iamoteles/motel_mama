from sqlalchemy import Column, Integer, String, DateTime, JSON, Text
from datetime import datetime
from config.database import Base

class TipoHabitacionDB(Base):
    __tablename__ = "tipo_habitacion"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(50), nullable=False, index=True)
    precios = Column(JSON, nullable=False)  # Campo JSON para múltiples precios
    fecha_creacion = Column(DateTime, default=datetime.utcnow)
    fecha_actualizacion = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=True)
    activo = Column(Integer, default=1)