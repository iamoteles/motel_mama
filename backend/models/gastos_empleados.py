# models/gastos_empleados.py
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from config.database import Base
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class GastosEmpleadosDB(Base):
    __tablename__ = "gastos_empleados"

    id = Column(Integer, primary_key=True, index=True)
    id_empleado = Column(Integer, ForeignKey("empleado.id"), nullable=False)
    monto = Column(Float, nullable=False)
    descripcion = Column(String(255))
    arqueo = Column(Integer, nullable=False)
    fecha_creacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))

    empleado = relationship("EmpleadoDB", backref="gastos_empleados")