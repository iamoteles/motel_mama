from sqlalchemy import Column, Integer, String, DateTime, Text
from datetime import datetime
from config.database import Base

class RegimenDB(Base):
    __tablename__ = "regimen"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(100), nullable=False)
    descripcion = Column(Text)
    activo = Column(Integer, default=1)
    fecha_creacion = Column(DateTime, default=datetime.utcnow)