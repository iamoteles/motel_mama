from pydantic import BaseModel, Field
from datetime import datetime

class RegimenBase(BaseModel):
    nombre: str = Field(..., max_length=100)
    descripcion: str | None = None
    activo: int = Field(default=1, ge=0, le=1)

class RegimenCreate(RegimenBase):
    pass

class RegimenUpdate(BaseModel):
    nombre: str | None = Field(None, max_length=100)
    descripcion: str | None = None
    activo: int | None = Field(None, ge=0, le=1)

class RegimenResponse(RegimenBase):
    id: int
    fecha_creacion: datetime

    class Config:
        from_attributes = True