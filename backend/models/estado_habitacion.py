from sqlalchemy import Column, Integer, String, Time, DateTime, ForeignKey, Enum, Numeric
from datetime import datetime
import pytz
from config.database import Base
import enum

bogota_tz = pytz.timezone("America/Bogota")

class StatusEnum(str, enum.Enum):
    available = "available"
    occupied = "occupied"
    cleaning = "cleaning"

class EstadoHabitacionDB(Base):
    __tablename__ = "estado_habitacion"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    id_habitacion = Column(Integer, ForeignKey("habitacion.id"), nullable=False, unique=True)
    status = Column(Enum(StatusEnum), default=StatusEnum.available, nullable=False)
    entry_time = Column(Time, nullable=True)
    exit_time = Column(Time, nullable=True)
    amanecida_activa = Column(Integer, nullable=True)
    amanecida_precio = Column(Numeric(10, 2), nullable=False)
    reserva = Column(Integer, nullable=True)
    updated_at = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))
    locked_by = Column(String(255), nullable=True)
    locked_at = Column(DateTime, nullable=True)
    id_usuario_activo = Column(Integer, ForeignKey("usuarios.id"), nullable=True, index=True)