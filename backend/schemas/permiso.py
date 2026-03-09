from pydantic import BaseModel
from typing import List

class PermisoBase(BaseModel):
    modulo: str
    acciones: List[str]

class PermisoCreate(PermisoBase):
    perfil_id: int

class PermisoResponse(PermisoBase):
    id: int
    perfil_id: int

    class Config:
        from_attributes = True