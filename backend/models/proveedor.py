from sqlalchemy import Column, Integer, String
from config.database import Base

class ProveedorDB(Base):
    __tablename__ = "proveedor"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nit = Column(String(20), nullable=True)
    nombre = Column(String(50), nullable=True)
    direccion = Column(String(50), nullable=True)
    telefono = Column(String(15), nullable=True)
    activo = Column(Integer, default=1)