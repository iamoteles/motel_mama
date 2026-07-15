import json
from pydantic import BaseModel, Field, validator
from datetime import datetime


class TipoHabitacionEnReserva(BaseModel):
    """Datos del tipo_habitacion embebidos en la respuesta"""
    id:     int
    nombre: str

    class Config:
        from_attributes = True


class TipoHabitacionReservaBase(BaseModel):
    tipo_habitacion_id: int = Field(..., gt=0, description="ID del tipo_habitacion existente")
    precios:            str = Field(default="{}", description='JSON: {"68": 20000, "128": 25000}')
    activo:             int = Field(default=1, ge=0, le=1)

    @validator("precios")
    def validate_precios(cls, v):
        try:
            obj = json.loads(v)
            if not isinstance(obj, dict):
                raise ValueError("precios debe ser un objeto JSON")
            for key, val in obj.items():
                if not str(key).isdigit():
                    raise ValueError(f"La clave '{key}' debe ser un número entero (minutos)")
                if not isinstance(val, (int, float)) or val < 0:
                    raise ValueError(f"El precio para '{key}' debe ser un número positivo")
        except json.JSONDecodeError:
            raise ValueError("precios debe ser un JSON válido")
        return v


class TipoHabitacionReservaCreate(TipoHabitacionReservaBase):
    pass


class TipoHabitacionReservaUpdate(BaseModel):
    tipo_habitacion_id: int | None = Field(None, gt=0)
    precios:            str | None = None
    activo:             int | None = Field(None, ge=0, le=1)

    @validator("precios")
    def validate_precios(cls, v):
        if v is not None:
            try:
                obj = json.loads(v)
                if not isinstance(obj, dict):
                    raise ValueError("precios debe ser un objeto JSON")
            except json.JSONDecodeError:
                raise ValueError("precios debe ser un JSON válido")
        return v


class TipoHabitacionReservaResponse(TipoHabitacionReservaBase):
    id:                  int
    tipo_habitacion:     TipoHabitacionEnReserva | None = None  # ← nombre incluido
    fecha_creacion:      datetime | None
    fecha_actualizacion: datetime | None

    class Config:
        from_attributes = True
