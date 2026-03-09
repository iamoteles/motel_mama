from sqlalchemy import Column, Integer, DateTime, ForeignKey
from datetime import datetime
from config.database import Base
import pytz

bogota_tz = pytz.timezone("America/Bogota")

class AlimentarProductoDB(Base):
    __tablename__ = "alimentar_productos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    id_producto = Column(Integer, ForeignKey("productos.id"), nullable=False)
    cantidad_stock = Column(Integer, nullable=False)
    fecha_creacion = Column(DateTime, default=lambda: datetime.now(bogota_tz), onupdate=lambda: datetime.now(bogota_tz))
    arqueo = Column(Integer, nullable=False)