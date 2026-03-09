from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship
from config.database import Base

class PerfilDB(Base):
    __tablename__ = "perfiles"

    id   = Column(Integer, primary_key=True, index=True)
    nombre      = Column(String(100), unique=True, nullable=False)
    descripcion = Column(String(255))

    usuarios = relationship("UsuarioDB", back_populates="perfil")
    permisos = relationship("PermisoDB", back_populates="perfil", cascade="all, delete-orphan")