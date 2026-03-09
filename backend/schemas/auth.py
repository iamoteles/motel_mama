from pydantic import BaseModel, EmailStr
from typing import Optional, List
from schemas.perfil import PerfilResponse  # ← agrega
from schemas.permiso import PermisoResponse  # ← agrega

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str
    user: dict

class TokenRefresh(BaseModel):
    access_token: str
    token_type: str

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class PermisoItem(BaseModel):
    modulo: str
    acciones: str

class PerfilSimple(BaseModel):
    id: int
    nombre: str
    descripcion: Optional[str] = None
    
    class Config:
        from_attributes = True

class UserMeData(BaseModel):
    id: int
    nombre: str
    email: str
    perfil: Optional[PerfilSimple] = None
    permisos: List[PermisoItem]

class UserMeResponse(BaseModel):
    success: bool
    user: UserMeData