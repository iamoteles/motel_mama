from sqlalchemy import Column, Integer, String, Numeric, ForeignKey
from sqlalchemy.orm import relationship
from config.database import Base

class VentaProductoDB(Base):
    __tablename__ = "venta_producto"
    __table_args__ = {'extend_existing': True}
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    id_venta = Column(Integer, ForeignKey("venta.id", ondelete="CASCADE"), nullable=False)
    product_code = Column(String(50), nullable=False)
    product_description = Column(String(255))
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Numeric(10, 2), nullable=False)
    subtotal = Column(Numeric(10, 2), nullable=False)
    
    # Relación con venta
    venta = relationship("VentaDB", back_populates="productos")