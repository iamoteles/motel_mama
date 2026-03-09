# schemas/gastos_otros.py
from pydantic import BaseModel
from datetime import datetime

class GastosOtrosCreate(BaseModel):
    id_tipo_gasto: int
    monto: float
    credito: float = 0
    descripcion: str = ""
    arqueo: int

class GastosOtrosResponse(BaseModel):
    id: int
    id_tipo_gasto: int
    nombre_tipo_gasto: str
    monto: float
    credito: float
    descripcion: str
    arqueo: int
    fecha_creacion: datetime

    class Config:
        from_attributes = True