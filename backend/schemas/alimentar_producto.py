from pydantic import BaseModel, Field
from datetime import datetime

class AlimentarProductoBase(BaseModel):
    id_producto: int = Field(..., gt=0)
    cantidad_stock: int = Field(..., ge=0)
    arqueo: int = Field(..., ge=0)

class AlimentarProductoCreate(AlimentarProductoBase):
    pass

class AlimentarProductoUpdate(BaseModel):
    id_producto: int | None = Field(None, gt=0)
    cantidad_stock: int | None = Field(None, ge=0)
    arqueo: int | None = Field(None, ge=0)

class AlimentarProductoResponse(AlimentarProductoBase):
    id: int
    fecha_creacion: datetime | None

    class Config:
        from_attributes = True

class AlimentarProductoConProductoResponse(AlimentarProductoResponse):
    nombre_producto: str

class AlimentarProductoFlat(BaseModel):
    id: int
    id_producto: int
    cantidad_stock: int
    arqueo: int
    fecha_creacion: datetime | None
    nombre_producto: str

    class Config:
        from_attributes = True