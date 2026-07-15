
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from config.database import Base


class TipoHabitacionReservaDB(Base):
    __tablename__ = "tipo_habitacion_reserva"

    id                   = Column(Integer, primary_key=True, index=True, autoincrement=True)
    tipo_habitacion_id   = Column(Integer, ForeignKey("tipo_habitacion.id"), nullable=False)  # ← FK nueva
    precios              = Column(String(2000), nullable=False, default="{}")
    # JSON: {"68": 20000, "128": 25000, ...}  clave=minutos, valor=precio
    activo               = Column(Integer, default=1)
    fecha_creacion       = Column(DateTime, default=datetime.utcnow, nullable=True)
    fecha_actualizacion  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=True)

    tipo_habitacion = relationship("TipoHabitacionDB", lazy="joined")
    # TipoHabitacionDB es el modelo existente de la tabla tipo_habitacion