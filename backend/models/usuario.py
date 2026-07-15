from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey  # ← agregados
from sqlalchemy.orm import relationship  # ← agregado
from datetime import datetime
from config.database import Base

class UsuarioDB(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    activo = Column(Boolean, default=True)
    fecha_creacion = Column(DateTime, default=datetime.now)
    perfil_id = Column(Integer, ForeignKey("perfiles.id"), nullable=True)
    ultimo_arqueo_login = Column(Integer, nullable=True)  # 🆕 arqueo activo en el momento del último login
    perfil = relationship("PerfilDB", back_populates="usuarios")