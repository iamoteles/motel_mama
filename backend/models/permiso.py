from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from config.database import Base

class PermisoDB(Base):
    __tablename__ = "permisos"

    id        = Column(Integer, primary_key=True, index=True)
    perfil_id = Column(Integer, ForeignKey("perfiles.id"), nullable=False)
    modulo    = Column(String(100), nullable=False)
    acciones  = Column(String(500), nullable=False)  # JSON string

    perfil = relationship("PerfilDB", back_populates="permisos")