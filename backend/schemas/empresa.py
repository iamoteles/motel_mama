from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class RegimenEmpresaResponse(BaseModel):
    id: int
    nombre: str
    descripcion: str | None

    class Config:
        from_attributes = True

class EmpresaResponse(BaseModel):
    id: int
    nombre: str
    nit: str
    direccion: str | None
    telefono: str | None
    id_regimen: int
    fecha_creacion: datetime
    regimen: RegimenEmpresaResponse  # ✅ incluye el régimen

    class Config:
        from_attributes = True

class EmpresaUpdate(BaseModel):
    nombre: Optional[str] = Field(None, max_length=100)
    nit: Optional[str] = Field(None, max_length=20)
    direccion: Optional[str] = Field(None, max_length=200)
    telefono: Optional[str] = Field(None, max_length=20)
    id_regimen: Optional[int] = None