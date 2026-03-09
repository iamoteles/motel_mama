# ==================== schemas/producto.py ====================
from pydantic import BaseModel, Field, validator
from datetime import datetime
from decimal import Decimal

class ProductoBase(BaseModel):
    nombre: str = Field(..., min_length=1, max_length=50)
    precio: str = Field(..., max_length=8, description="Precio como string (máx 8 caracteres)")
    iva: int = Field(default=0, description="IVA del producto")
    cantidad: int = Field(default=0, ge=0, description="Cantidad del producto")
    stock: int = Field(default=0, ge=0, description="Stock disponible")
    activo: int = Field(default=1, ge=0, le=1)
    
    @validator('precio')
    def validate_precio(cls, v):
        if not v:
            raise ValueError('El precio no puede estar vacío')
        # Validar que sea un número válido (puede contener decimales)
        try:
            float(v.replace(',', '.'))
        except ValueError:
            raise ValueError('El precio debe ser un valor numérico válido')
        return v
    
    @validator('iva')
    def validate_iva(cls, v):
        if v < 0 or v > 100:
            raise ValueError('El IVA debe estar entre 0 y 100')
        return v

class ProductoCreate(ProductoBase):
    pass

class ProductoUpdate(BaseModel):
    nombre: str | None = Field(None, min_length=1, max_length=50)
    precio: str | None = Field(None, max_length=8)
    iva: int | None = Field(None, ge=0, le=100)
    cantidad: int | None = Field(None, ge=0)
    stock: int | None = Field(None, ge=0)
    activo: int | None = Field(None, ge=0, le=1)
    
    @validator('precio')
    def validate_precio(cls, v):
        if v is not None:
            try:
                float(v.replace(',', '.'))
            except ValueError:
                raise ValueError('El precio debe ser un valor numérico válido')
        return v

class ProductoResponse(ProductoBase):
    id: int
    fecha_creacion: datetime | None
    fecha_actualizacion: datetime | None
    precio_con_iva: float | None = None
    
    class Config:
        from_attributes = True

class ProductoStockResponse(BaseModel):
    id: int
    nombre: str
    stock: int
    cantidad: int
    estado: str
    
    class Config:
        from_attributes = True

