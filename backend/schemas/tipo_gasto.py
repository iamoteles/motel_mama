from pydantic import BaseModel, Field
from datetime import datetime

class TipoGastoBase(BaseModel):
    nombre: str = Field(..., min_length=1, max_length=50)
    activo: int = Field(default=1, ge=0, le=1)

class TipoGastoCreate(TipoGastoBase):
    pass

class TipoGastoUpdate(BaseModel):
    nombre: str | None = Field(None, min_length=1, max_length=50)
    activo: int | None = Field(None, ge=0, le=1)

class TipoGastoResponse(TipoGastoBase):
    id: int
    fecha_creacion: datetime | None
    
    class Config:
        from_attributes = True