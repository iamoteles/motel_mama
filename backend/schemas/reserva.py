from pydantic import BaseModel, Field, validator
from datetime import datetime
 
CANALES_VALIDOS = {"interno", "web", "llamada", "whatsapp"}
ESTADOS_VALIDOS = {"reservada", "en_uso", "usado", "cancelada"}
METODOS_PAGO_VALIDOS = {"sin_pago", "efectivo", "datafono", "transferencia", "pasarela"}
 
 
class TipoHabitacionReservaEnReserva(BaseModel):
    id:      int
    precios: str
    tipo_habitacion: "TipoHabitacionEnReserva | None" = None
 
    class Config:
        from_attributes = True


class TipoHabitacionEnReserva(BaseModel):
    id: int
    nombre: str

    class Config:
        from_attributes = True
 
 
class ReservaBase(BaseModel):
    tipo_habitacion_reserva_id: int      = Field(..., gt=0)
    minutos:                    int      = Field(..., gt=0)
    precio:                     str      = Field(..., max_length=12)
    nombre_cliente:             str | None = Field(None, max_length=100)
    telefono:                   str | None = Field(None, max_length=20)
    documento:                  str | None = Field(None, max_length=30)
    fecha_entrada:              datetime
    canal:                      str      = Field(default="interno", max_length=30)
    estado:                     str      = Field(default="reservada", max_length=20)
    metodo_pago:                str      = Field(default="sin_pago", max_length=30)
    referencia_pago:            str | None = Field(None, max_length=100)
    valor_pagado:               str      = Field(default="0", max_length=12)
    notas:                      str | None = None
    arqueo:                     int | None = None  # 🆕 arqueo activo al momento de reservar (lo calcula el servidor)
    habitacion:                 str | None = None  # 🆕 nombre de la habitación asignada al usarse (lo asigna el servidor)
 
    @validator("canal")
    def validate_canal(cls, v):
        if v.lower() not in CANALES_VALIDOS:
            raise ValueError(f"Canal inválido. Opciones: {', '.join(CANALES_VALIDOS)}")
        return v.lower()
 
    @validator("estado")
    def validate_estado(cls, v):
        if v.lower() not in ESTADOS_VALIDOS:
            raise ValueError(f"Estado inválido. Opciones: {', '.join(ESTADOS_VALIDOS)}")
        return v.lower()
 
    @validator("metodo_pago")
    def validate_metodo_pago(cls, v):
        if v.lower() not in METODOS_PAGO_VALIDOS:
            raise ValueError(f"MÃ©todo de pago invÃ¡lido. Opciones: {', '.join(METODOS_PAGO_VALIDOS)}")
        return v.lower()

    @validator("telefono")
    def validate_telefono(cls, v):
        if v is None:
            return v
        limpio = v.strip()
        if not limpio:
            raise ValueError("El telÃ©fono es obligatorio")
        return limpio

    @validator("precio")
    def validate_precio(cls, v):
        try:
            if float(v) < 0:
                raise ValueError("El precio no puede ser negativo")
        except ValueError:
            raise ValueError("El precio debe ser numérico")
        return v
 
 
    @validator("valor_pagado")
    def validate_valor_pagado(cls, v):
        try:
            if float(v) < 0:
                raise ValueError("El valor pagado no puede ser negativo")
        except ValueError:
            raise ValueError("El valor pagado debe ser numerico")
        return v


class ReservaCreate(ReservaBase):
    pass
 
 
class ReservaUpdate(BaseModel):
    tipo_habitacion_reserva_id: int | None      = Field(None, gt=0)
    minutos:                    int | None      = Field(None, gt=0)
    precio:                     str | None      = Field(None, max_length=12)
    nombre_cliente:             str | None      = Field(None, max_length=100)
    telefono:                   str | None      = Field(None, min_length=7, max_length=20)
    documento:                  str | None      = Field(None, max_length=30)
    fecha_entrada:              datetime | None = None
    canal:                      str | None      = Field(None, max_length=30)
    estado:                     str | None      = Field(None, max_length=20)
    metodo_pago:                str | None      = Field(None, max_length=30)
    referencia_pago:            str | None      = Field(None, max_length=100)
    valor_pagado:               str | None      = Field(None, max_length=12)
    notas:                      str | None      = None
 
    @validator("canal")
    def validate_canal(cls, v):
        if v and v.lower() not in CANALES_VALIDOS:
            raise ValueError(f"Canal inválido.")
        return v.lower() if v else v
 
    @validator("estado")
    def validate_estado(cls, v):
        if v and v.lower() not in ESTADOS_VALIDOS:
            raise ValueError(f"Estado inválido.")
        return v.lower() if v else v
 
 
    @validator("metodo_pago")
    def validate_metodo_pago(cls, v):
        if v and v.lower() not in METODOS_PAGO_VALIDOS:
            raise ValueError("Metodo de pago invalido.")
        return v.lower() if v else v


class ReservaResponse(ReservaBase):
    id:                         int
    tipo_habitacion_reserva:    TipoHabitacionReservaEnReserva | None = None
    fecha_creacion:             datetime | None
    fecha_actualizacion:        datetime | None
 
    class Config:
        from_attributes = True