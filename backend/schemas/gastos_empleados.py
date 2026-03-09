# schemas/gastos_empleados.py
from pydantic import BaseModel
from datetime import datetime

class GastosEmpleadosCreate(BaseModel):
    id_empleado: int
    monto: float
    descripcion: str = ""
    arqueo: int

class GastosEmpleadosResponse(BaseModel):
    id: int
    id_empleado: int
    nombre_empleado: str
    monto: float
    descripcion: str
    arqueo: int
    fecha_creacion: datetime

    class Config:
        from_attributes = True