from pydantic import BaseModel, Field
from datetime import datetime

class CajaMenorBase(BaseModel):
    monto: float = Field(..., gt=0)
    descripcion: str | None = Field(None, max_length=255)
    arqueo: float | None

class CajaMenorCreate(CajaMenorBase):
    pass

class CajaMenorUpdate(BaseModel):
    monto: float | None = Field(None, gt=0)
    descripcion: str | None = Field(None, max_length=255)
    arqueo: float | None

class CajaMenorResponse(CajaMenorBase):
    id: int
    fecha_creacion: datetime

    class Config:
        from_attributes = True