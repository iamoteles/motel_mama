from pydantic import BaseModel, Field, validator
from datetime import datetime
from typing import Dict, Any

class TipoHabitacionBase(BaseModel):
    nombre: str = Field(..., min_length=1, max_length=50)
    precios: Dict[str, Any] = Field(..., description="Objeto JSON con precios del tipo de habitación")
    activo: int = Field(default=1, ge=0, le=1)
    
    @validator('precios')
    def validate_precios(cls, v):
        if not isinstance(v, dict):
            raise ValueError('precios debe ser un objeto JSON válido')
        return v

class TipoHabitacionCreate(TipoHabitacionBase):
    pass

class TipoHabitacionUpdate(BaseModel):
    nombre: str | None = Field(None, min_length=1, max_length=50)
    precios: Dict[str, Any] | None = Field(None, description="Objeto JSON con precios del tipo de habitación")
    activo: int | None = Field(None, ge=0, le=1)
    
    @validator('precios')
    def validate_precios(cls, v):
        if v is not None and not isinstance(v, dict):
            raise ValueError('precios debe ser un objeto JSON válido')
        return v

class TipoHabitacionResponse(TipoHabitacionBase):
    id: int
    fecha_creacion: datetime
    fecha_actualizacion: datetime | None
    
    class Config:
        from_attributes = True

