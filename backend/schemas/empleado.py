from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class EmpleadoBase(BaseModel):
    nombre: str = Field(..., min_length=1, max_length=50)
    direccion: Optional[str] = Field(default=None, max_length=20)
    telefono: Optional[str] = Field(default=None, max_length=20)
    activo: Optional[int] = Field(default=0, ge=0, le=1)

class EmpleadoCreate(EmpleadoBase):
    pass

class EmpleadoUpdate(BaseModel):
    nombre: Optional[str] = Field(None, min_length=1, max_length=50)
    direccion: Optional[str] = Field(default=None, max_length=100)
    telefono: Optional[str] = Field(default=None, max_length=15)
    activo: Optional[int] = Field(default=0, ge=0, le=1)

class EmpleadoResponse(BaseModel):
    id: int
    nombre: str
    direccion: Optional[str] = None
    telefono: Optional[str] = None
    activo: int
    fecha_creacion: datetime
    fecha_actualizacion: Optional[datetime] = None
    
    class Config:
        from_attributes = True
