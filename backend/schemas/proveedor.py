from pydantic import BaseModel, Field
from typing import Optional

class ProveedorBase(BaseModel):
    nit: str | None = Field(None, max_length=20)
    nombre: str | None = Field(None, max_length=50)
    direccion: str | None = Field(None, max_length=50)
    telefono: str | None = Field(None, max_length=15)
    activo: int = Field(default=1, ge=0, le=1)

class ProveedorCreate(BaseModel):
    nit: Optional[str] = Field(None, max_length=20)
    nombre: Optional[str] = Field(None, max_length=50)
    direccion: Optional[str] = Field(None, max_length=50)
    telefono: Optional[str] = Field(None, max_length=15)
    activo: Optional[int] = Field(default=0, ge=0, le=1)

class ProveedorUpdate(BaseModel):
    nit: str | None = Field(None, max_length=20)
    nombre: str | None = Field(None, max_length=50)
    direccion: str | None = Field(None, max_length=50)
    telefono: str | None = Field(None, max_length=15)
    activo: int | None = Field(None, ge=0, le=1)

class ProveedorResponse(ProveedorBase):
    id: int
    
    class Config:
        from_attributes = True

