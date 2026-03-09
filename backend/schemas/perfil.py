from pydantic import BaseModel
from typing import List
from .permiso import PermisoResponse

class PerfilBase(BaseModel):
    nombre: str
    descripcion: str | None = None

class PerfilCreate(PerfilBase):
    pass

class PerfilResponse(PerfilBase):
    id: int

    class Config:
        from_attributes = True