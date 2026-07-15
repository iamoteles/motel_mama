from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Optional
from schemas.perfil import PerfilResponse

class UsuarioBase(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=100)
    email: EmailStr

class UsuarioCreate(UsuarioBase):
    nombre: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6)
    activo: bool = True
    perfil_id: int = Field(..., gt=0)

class UsuarioUpdate(BaseModel):
    nombre: str | None = Field(None, min_length=2, max_length=100)
    email: EmailStr | None = None
    activo: bool
    perfil_id: int | None = Field(None, gt=0)

class UsuarioResponse(UsuarioBase):
    id: int
    activo: bool
    fecha_creacion: datetime
    ultimo_arqueo_login: Optional[int] = None  # 🆕
    perfil: Optional[PerfilResponse] = None

    class Config:
        from_attributes = True