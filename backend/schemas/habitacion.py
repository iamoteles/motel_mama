from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List, Dict
from decimal import Decimal

class HabitacionBase(BaseModel):
    nombre: str = Field(..., min_length=1, max_length=50)
    id_tipo_habitacion: int = Field(..., gt=0, description="ID del tipo de habitación")
    activo: int = Field(default=1, ge=0, le=1)

class HabitacionCreate(HabitacionBase):
    pass

class HabitacionUpdate(BaseModel):
    nombre: str | None = Field(None, min_length=1, max_length=50)
    id_tipo_habitacion: int | None = Field(None, gt=0)
    activo: int | None = Field(None, ge=0, le=1)

class HabitacionResponse(HabitacionBase):
    id: int
    nombre: str
    id_tipo_habitacion: int
    activo: int | None = Field(None, ge=0, le=1)
    # Campo adicional para mostrar el nombre del tipo de habitación
    nombre_tipo: str = Field(..., alias="nombre_tipo_habitacion")
    fecha_creacion: datetime | None
    fecha_actualizacion: datetime | None    

    class Config:
        from_attributes = True
        populate_by_name = True # Permite usar el alias en la respuesta

#Por alguna razón, cloud agregó estas class acá ----
#------
class TipoHabitacionInfo(BaseModel):
    id: int
    nombre: str
    precios: Dict[str, int]  # {"60": 20000, "120": 30000}
    
    class Config:
        from_attributes = True

class ProductoTempResponse(BaseModel):
    code: str
    description: Optional[str] = None
    quantity: int
    price: Decimal
    
    class Config:
        from_attributes = True

class HabitacionEstadoResponse(BaseModel):
    id: int
    nombre: str
    tipo: TipoHabitacionInfo
    status: str
    entryTime: Optional[str] = None
    time: Optional[str] = None
    products: List[ProductoTempResponse] = []
    
    class Config:
        from_attributes = True