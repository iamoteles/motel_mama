# models/reporte_programado.py
from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text
from datetime import datetime
from config.database import Base
import json

class ReporteProgramadoDB(Base):
    __tablename__ = "reportes_programados"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    job_id = Column(String(255), nullable=False, unique=True, index=True)
    id_usuario = Column(Integer, nullable=False, index=True)
    tipo_reporte = Column(String(50), nullable=False)
    frecuencia = Column(String(20), nullable=False)
    hora = Column(String(5), nullable=False)
    _emails = Column('emails', Text, nullable=False)  # Columna privada
    _configuracion = Column('configuracion', Text, nullable=True)  # Columna privada
    activo = Column(Boolean, default=True, nullable=False)
    fecha_creacion = Column(DateTime, default=datetime.utcnow, nullable=False)
    fecha_actualizacion = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    ultima_ejecucion = Column(DateTime, nullable=True)
    proxima_ejecucion = Column(DateTime, nullable=True)
    
    @property
    def emails(self):
        """Obtener emails como lista de Python"""
        if self._emails:
            try:
                return json.loads(self._emails)
            except:
                return []
        return []
    
    @emails.setter
    def emails(self, value):
        """Guardar emails como JSON string"""
        if isinstance(value, list):
            self._emails = json.dumps(value)
        elif isinstance(value, str):
            self._emails = value
        else:
            self._emails = json.dumps([])
    
    @property
    def configuracion(self):
        """Obtener configuración como dict de Python"""
        if self._configuracion:
            try:
                return json.loads(self._configuracion)
            except:
                return None
        return None
    
    @configuracion.setter
    def configuracion(self, value):
        """Guardar configuración como JSON string"""
        if isinstance(value, dict):
            self._configuracion = json.dumps(value)
        elif isinstance(value, str):
            self._configuracion = value
        else:
            self._configuracion = None