from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime

class ArqueoCierreCreate(BaseModel):
    ventas: int = Field(..., ge=0)
    ventas_efectivo: int = Field(..., ge=0)
    ventas_nequi: int = Field(..., ge=0)
    ventas_datafono: int = Field(..., ge=0)
    venta_total: int = Field(..., ge=0)
    ingreso_caja: int = Field(..., ge=0)
    patio: int = Field(..., ge=0)
    # 🆕 Reservas y su desglose por método de pago
    reservas: int = Field(default=0, ge=0)
    reservas_efectivo: int = Field(default=0, ge=0)
    reservas_transferencia: int = Field(default=0, ge=0)
    reservas_datafono: int = Field(default=0, ge=0)
    reservas_web: int = Field(default=0, ge=0)
    egreso_proveedor: int = Field(..., ge=0)  # ✅ sin "s"
    egreso_empleado: int = Field(..., ge=0)   # ✅ sin "s"
    egreso_otros: int = Field(..., ge=0)
    egreso_total: int = Field(..., ge=0)
    creditos: int = Field(..., ge=0)
    sub_total: int = Field(..., ge=0)
    cuadre_manual: int = Field(..., ge=0)
    descuadre: int = Field(..., ge=0, le=1)
    arqueo: int = Field(..., gt=0)

    model_config = ConfigDict(extra='forbid')

class ArqueoCierreResponse(BaseModel):
    id: int
    ventas: int
    ventas_efectivo: int
    ventas_nequi: int
    ventas_datafono: int
    venta_total: int
    ingreso_caja: int
    patio: int
    reservas: int
    reservas_efectivo: int
    reservas_transferencia: int
    reservas_datafono: int
    reservas_web: int
    egreso_proveedor: int  # ✅ sin "s"
    egreso_empleado: int   # ✅ sin "s"
    egreso_otros: int
    egreso_total: int
    creditos: int
    sub_total: int
    cuadre_manual: int
    descuadre: int
    arqueo: int
    fecha_creacion: datetime

    model_config = ConfigDict(from_attributes=True)

class ArqueoCierreUpdate(BaseModel):
    ventas: Optional[int] = Field(None, ge=0)
    ventas_efectivo: Optional[int] = Field(None, ge=0)
    ventas_nequi: Optional[int] = Field(None, ge=0)
    ventas_datafono: Optional[int] = Field(None, ge=0)
    venta_total: Optional[int] = Field(None, ge=0)
    ingreso_caja: Optional[int] = Field(None, ge=0)
    patio: Optional[int] = Field(None, ge=0)
    reservas: Optional[int] = Field(None, ge=0)
    reservas_efectivo: Optional[int] = Field(None, ge=0)
    reservas_transferencia: Optional[int] = Field(None, ge=0)
    reservas_datafono: Optional[int] = Field(None, ge=0)
    reservas_web: Optional[int] = Field(None, ge=0)
    egreso_proveedor: Optional[int] = Field(None, ge=0)  # ✅ sin "s"
    egreso_empleado: Optional[int] = Field(None, ge=0)   # ✅ sin "s"
    egreso_otros: Optional[int] = Field(None, ge=0)
    egreso_total: Optional[int] = Field(None, ge=0)
    creditos: Optional[int] = Field(None, ge=0)
    sub_total: Optional[int] = Field(None, ge=0)
    cuadre_manual: Optional[int] = Field(None, ge=0)
    descuadre: Optional[int] = Field(None, ge=0, le=1)
    arqueo: Optional[int] = Field(None, gt=0)

    model_config = ConfigDict(extra='forbid')

class ArqueoCierreResumen(BaseModel):
    total_ventas: int
    total_egresos: int
    saldo_final: int
    total_registros: int