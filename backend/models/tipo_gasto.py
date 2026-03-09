from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from config.database import Base

class TipoGastoDB(Base):
    __tablename__ = "tipo_gasto"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(50), nullable=False, index=True)
    fecha_creacion = Column(DateTime, default=datetime.utcnow, nullable=True)
    activo = Column(Integer, default=1)