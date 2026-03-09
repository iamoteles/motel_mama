from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey, UniqueConstraint
from datetime import datetime
from config.database import Base

class HabitacionProductoTempDB(Base):
    __tablename__ = "habitacion_producto_temp"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    id_habitacion = Column(Integer, ForeignKey("habitacion.id"), nullable=False)
    product_code = Column(String(50), nullable=False)
    product_description = Column(String(255))
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Numeric(10, 2), nullable=False)
    created_at = Column(DateTime, default=datetime.now)
    
    __table_args__ = (
        UniqueConstraint('id_habitacion', 'product_code', name='uq_habitacion_producto'),
    )