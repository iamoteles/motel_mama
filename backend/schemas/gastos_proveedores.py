from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class GastosProveedoresCreate(BaseModel):
    id_proveedor: int
    factura: str
    monto: float
    credito: float = 0
    arqueo: int

class GastosProveedoresResponse(BaseModel):
    id: int
    id_proveedor: int
    nombre_proveedor: str
    factura: str
    monto: float
    credito: float
    arqueo: int
    fecha_creacion: datetime

    class Config:
        from_attributes = True

class GastosProveedoresDetalladoResponse(BaseModel):
    id: int
    id_proveedor: int          # FK → gastos_proveedores.id
    product_code: str
    product_description: Optional[str] = None
    quantity: int

    class Config:
        from_attributes = True