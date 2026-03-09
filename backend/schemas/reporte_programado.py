# schemas/reporte_programado.py
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
from datetime import datetime

class ReporteProgramadoBase(BaseModel):
    tipo_reporte: str = Field(..., description="Tipo de reporte: gastos_varios, ventas, productos, etc.")
    frecuencia: str = Field(..., description="Frecuencia: diario, semanal, quincenal, mensual")
    hora: str = Field(..., description="Hora de envío en formato HH:MM")
    emails: List[EmailStr] = Field(..., description="Lista de emails destinatarios")
    configuracion: Optional[dict] = Field(None, description="Configuración adicional (filtros, etc.)")

class ReporteProgramadoCreate(ReporteProgramadoBase):
    pass

class ReporteProgramadoUpdate(BaseModel):
    frecuencia: Optional[str] = None
    hora: Optional[str] = None
    emails: Optional[List[EmailStr]] = None
    configuracion: Optional[dict] = None
    activo: Optional[bool] = None

class ReporteProgramadoResponse(ReporteProgramadoBase):
    id: int
    job_id: str
    id_usuario: int
    activo: bool
    fecha_creacion: datetime
    fecha_actualizacion: datetime
    ultima_ejecucion: Optional[datetime]
    proxima_ejecucion: Optional[datetime]
    
    class Config:
        from_attributes = True