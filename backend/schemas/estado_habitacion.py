from pydantic import BaseModel, Field
from datetime import time, datetime
from typing import Optional

class EstadoHabitacionBase(BaseModel):
    status: str = Field(..., pattern="^(available|occupied|cleaning)$")

class EstadoHabitacionCreate(EstadoHabitacionBase):
    id_habitacion: int
    entry_time: Optional[time] = None

class EstadoHabitacionUpdate(BaseModel):
    status: Optional[str] = Field(None, pattern="^(available|occupied|cleaning)$")
    entry_time: Optional[time] = None
    exit_time: Optional[time] = None
    reserva: Optional[int] = None

class EstadoHabitacionResponse(EstadoHabitacionBase):
    id: int
    id_habitacion: int
    entry_time: Optional[time] = None
    exit_time: Optional[time] = None
    updated_at: datetime
    amanecida_activa: bool = False
    amanecida_precio: Optional[float] = None
    reserva: Optional[int] = None
    
    class Config:
        from_attributes = True