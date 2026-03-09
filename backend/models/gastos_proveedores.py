# models/gastos_proveedores.py
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from config.database import Base
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class GastosProveedoresDB(Base):
    __tablename__ = "gastos_proveedores"

    id = Column(Integer, primary_key=True, index=True)
    id_proveedor = Column(Integer, ForeignKey("proveedor.id"), nullable=False)
    factura = Column(String(50), nullable=False)
    monto = Column(Float, nullable=False)
    credito = Column(Float, default=0)
    arqueo = Column(Integer, nullable=False)
    fecha_creacion = Column(DateTime, default=datetime.now)

    proveedor = relationship("ProveedorDB", backref="gastos_proveedores")