# models/gastos_proveedores_detallado.py
from sqlalchemy import Column, Integer, String, ForeignKey
from config.database import Base

class GastosProveedoresDetalladoDB(Base):
    __tablename__ = "gastos_proveedores_detallado"

    id = Column(Integer, primary_key=True, index=True)
    id_proveedor = Column(Integer, ForeignKey("gastos_proveedores.id"), nullable=False)
    product_code = Column(String(50))
    product_description = Column(String(255))
    quantity = Column(Integer, nullable=False)