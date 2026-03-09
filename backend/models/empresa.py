from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from config.database import Base
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class EmpresaDB(Base):
    __tablename__ = "empresa"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), nullable=False)
    nit = Column(String(20), nullable=False, unique=True)
    direccion = Column(String(200))
    telefono = Column(String(20))
    id_regimen = Column(Integer, ForeignKey("regimen.id"))
    fecha_creacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))

    regimen = relationship("RegimenDB", lazy="joined")  # ✅ carga automática