from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from config.database import Base
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class PatioDB(Base):
    __tablename__ = "patio"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    id_producto = Column(Integer, nullable=False, default=0)
    cantidad = Column(Integer, nullable=False, default=0)
    valor = Column(Integer, nullable=False, default=0)
    total = Column(Integer, nullable=False, default=0)    
    fecha_creacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))
    arqueo = Column(Integer, nullable=False)  # Sin valor predeterminado