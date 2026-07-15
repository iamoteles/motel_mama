from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from config.database import Base
 
class ReservaDB(Base):
    __tablename__ = "reservas"
 
    id                          = Column(Integer, primary_key=True, index=True, autoincrement=True)
    tipo_habitacion_reserva_id  = Column(Integer, ForeignKey("tipo_habitacion_reserva.id"), nullable=False)
    minutos                     = Column(Integer, nullable=False)        # tiempo elegido
    precio                      = Column(String(12), nullable=False)     # precio snapshot
    nombre_cliente              = Column(String(100), nullable=True)
    telefono                    = Column(String(20),  nullable=False)
    documento                   = Column(String(30),  nullable=True)
    fecha_entrada               = Column(DateTime, nullable=False)
    canal                       = Column(String(30), nullable=False, default="interno")
    estado                      = Column(String(20), nullable=False, default="reservada")
    metodo_pago                 = Column(String(30), nullable=False, default="sin_pago")
    referencia_pago             = Column(String(100), nullable=True)
    valor_pagado                = Column(String(12), nullable=False, default="0")
    notas                       = Column(Text, nullable=True)
    arqueo                      = Column(Integer, nullable=True)  # 🆕 arqueo activo al momento de reservar
    habitacion                  = Column(String(30), nullable=True)  # 🆕 nombre de la habitación asignada al usarse
    fecha_creacion              = Column(DateTime, default=datetime.utcnow, nullable=True)
    fecha_actualizacion         = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=True)
 
    tipo_habitacion_reserva = relationship("TipoHabitacionReservaDB", lazy="joined")