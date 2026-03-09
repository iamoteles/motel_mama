from sqlalchemy import Column, Integer, String, Text, TIMESTAMP
from sqlalchemy.sql import func
from config.database import Base

class ConfiguracionDB(Base):
    __tablename__ = "configuracion"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    clave = Column(String(50), nullable=False, unique=True, index=True)
    valor = Column(String(255), nullable=False)
    descripcion = Column(Text, nullable=True)
    actualizado_en = Column(TIMESTAMP, server_default=func.current_timestamp(), onupdate=func.current_timestamp())