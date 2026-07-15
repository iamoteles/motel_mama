from sqlalchemy import Column, Integer, String, Numeric, Time, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from config.database import Base
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class VentaDB(Base):
    __tablename__ = "venta"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    id_habitacion = Column(Integer, ForeignKey("habitacion.id"), nullable=False)
    invoice_number = Column(Integer, nullable=False, index=True)
    entry_time = Column(Time, nullable=False)
    exit_time = Column(Time, nullable=False)
    duration_minutes = Column(Integer, nullable=False)
    hourly_rate = Column(Numeric(10, 2), nullable=False)
    products_total = Column(Numeric(10, 2), default=0)
    total = Column(Numeric(10, 2), nullable=False)
    efectivo = Column(Numeric(10, 2), nullable=True)
    nequi = Column(Numeric(10, 2), nullable=True)
    datafono = Column(Numeric(10, 2), nullable=True)
    amanecida_activa = Column(Integer, nullable=True)
    reserva = Column(Integer, nullable=True) 
    arqueo = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))
    
    # Relación con productos
    productos = relationship("VentaProductoDB", back_populates="venta", cascade="all, delete-orphan")