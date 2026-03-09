from pydantic import BaseModel, Field
from datetime import datetime

class PatioBase(BaseModel):
    id_producto: int = Field(default=0, description="ID del producto")
    cantidad: int = Field(default=0, description="Cantidad")
    valor: int = Field(default=0, description="Valor")
    total: int = Field(default=0, description="Total")
    arqueo: int = Field(..., description="Arqueo (requerido)")

class PatioCreate(PatioBase):
    pass

class PatioResponse(PatioBase):
    id: int
    fecha_creacion: datetime

# Nuevo schema para respuesta con producto
class PatioConProductoResponse(PatioResponse):
    nombre_producto: str = Field(description="Nombre del producto")
    
class Config:
    from_attributes = True