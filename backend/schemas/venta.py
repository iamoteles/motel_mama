from pydantic import BaseModel, Field
from datetime import time, datetime
from decimal import Decimal
from typing import List, Optional

class ProductoVentaBase(BaseModel):
    product_code: str
    product_description: Optional[str] = None
    quantity: int = Field(..., gt=0)
    unit_price: Decimal = Field(..., gt=0)

class ProductoVentaCreate(ProductoVentaBase):
    pass

class ProductoVentaResponse(ProductoVentaBase):
    id: int
    subtotal: Decimal
    
    class Config:
        from_attributes = True

class VentaBase(BaseModel):
    id_habitacion: int
    entry_time: time
    exit_time: time
    duration_minutes: int
    hourly_rate: Decimal

class VentaCreate(VentaBase):
    products: List[ProductoVentaCreate] = []
    reserva: Optional[int] = None

class VentaResponse(VentaBase):
    id: int
    invoice_number: int
    products_total: Decimal
    total: Decimal
    created_at: datetime
    reserva: Optional[int] = None
    
    class Config:
        from_attributes = True

class VentaDetalleResponse(VentaResponse):
    productos: List[ProductoVentaResponse] = []
    
    class Config:
        from_attributes = True