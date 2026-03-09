from sqlalchemy import Column, Integer, String, Time, DateTime, Enum, Numeric, ForeignKey
from datetime import datetime
import pytz
from config.database import Base
import enum

bogota_tz = pytz.timezone("America/Bogota")

class AccionEnum(str, enum.Enum):
    facturacion = "facturacion"
    eliminacion = "eliminacion"

class HabitacionHistorialDB(Base):
    __tablename__ = "habitacion_historial"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    id_usuario_activo = Column(Integer, ForeignKey("usuarios.id"), nullable=False, index=True)
    id_usuario_accion = Column(Integer, ForeignKey("usuarios.id"), nullable=False, index=True)
    id_habitacion = Column(Integer, ForeignKey("habitacion.id"), nullable=False, index=True)
    nombre_habitacion = Column(String(50), nullable=True)
    accion = Column(Enum(AccionEnum), nullable=False, index=True)
    hora_ingreso = Column(Time, nullable=False)
    hora_salida = Column(Time, nullable=False)
    minutos_transcurridos = Column(Integer, nullable=False)
    id_venta = Column(Integer, nullable=True)
    monto_facturado = Column(Numeric(10, 2), nullable=True)
    arqueo = Column(Integer, nullable=False, index=True)
    fecha_creacion = Column(
        DateTime, 
        default=lambda: datetime.now(bogota_tz),
        nullable=False,
        index=True
    )