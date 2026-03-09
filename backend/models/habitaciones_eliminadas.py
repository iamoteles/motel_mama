# ==================== models/habitaciones_eliminadas.py ====================
from sqlalchemy import Column, Integer, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from config.database import Base
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class HabitacionesEliminadasDB(Base):
    __tablename__ = "habitaciones_eliminadas"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    id_habitacion = Column(Integer, ForeignKey("habitacion.id"), nullable=False)
    minutos = Column(Integer, nullable=False)
    arqueo = Column(Integer, nullable=False)
    fecha_creacion = Column(DateTime, default=lambda: datetime.now(bogota_tz))
    
    # Relación para acceder a la habitación
    habitacion = relationship("HabitacionDB")