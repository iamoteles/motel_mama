from sqlalchemy import Column, Integer
from config.database import Base

class ArqueoDB(Base):
    __tablename__ = "arqueo"
    
    numero = Column(Integer, primary_key=True)