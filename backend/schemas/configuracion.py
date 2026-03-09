from pydantic import BaseModel, Field
from datetime import datetime

class ConfiguracionBase(BaseModel):
    clave: str = Field(..., min_length=1, max_length=50, description="Clave única de configuración")
    valor: str = Field(..., min_length=1, max_length=255, description="Valor de la configuración")
    descripcion: str | None = Field(None, description="Descripción opcional de la configuración")

class ConfiguracionUpdate(BaseModel):
    clave: str | None = Field(None, min_length=1, max_length=50)
    valor: str | None = Field(None, min_length=1, max_length=255)
    descripcion: str | None = None

class ConfiguracionResponse(ConfiguracionBase):
    id: int
    actualizado_en: datetime
    
    class Config:
        from_attributes = True