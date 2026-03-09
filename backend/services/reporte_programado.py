# services/reporte_programado.py
from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.reporte_programado import ReporteProgramadoRepository
from schemas.reporte_programado import ReporteProgramadoCreate, ReporteProgramadoUpdate
from models.reporte_programado import ReporteProgramadoDB
from datetime import datetime
from typing import List, Optional
import json

class ReporteProgramadoService:
    def __init__(self, db: Session):
        self.repository = ReporteProgramadoRepository(ReporteProgramadoDB, db)
        self.db = db
    
    def create(self, reporte: ReporteProgramadoCreate, id_usuario: int, job_id: str):
        """Crear un nuevo reporte programado"""
        reporte_data = reporte.model_dump()
        reporte_data['id_usuario'] = id_usuario
        reporte_data['job_id'] = job_id
        reporte_data['fecha_creacion'] = datetime.utcnow()
        reporte_data['fecha_actualizacion'] = datetime.utcnow()
        reporte_data['activo'] = True
        
        # Convertir lista de emails a JSON string
        reporte_data['emails'] = json.dumps(reporte_data['emails'])
        
        # Convertir configuración a JSON string si existe
        if reporte_data.get('configuracion'):
            reporte_data['configuracion'] = json.dumps(reporte_data['configuracion'])
        
        return self.repository.create(reporte_data)
    
    def get_by_usuario(self, id_usuario: int) -> List[ReporteProgramadoDB]:
        """Obtener todos los reportes de un usuario"""
        return self.repository.get_by_usuario(id_usuario)
    # ¡No necesitas convertir nada! El modelo lo hace automáticamente
    
    def get_by_job_id(self, job_id: str) -> Optional[ReporteProgramadoDB]:
        """Obtener un reporte por su job_id"""
        return self.repository.get_by_job_id(job_id)
        # ¡No necesitas convertir nada!
    
    def get_activos(self) -> List[ReporteProgramadoDB]:
        """Obtener todos los reportes activos"""
        return self.repository.get_activos()
    
    def update(self, job_id: str, reporte_update: ReporteProgramadoUpdate):
        """Actualizar un reporte programado"""
        reporte = self.repository.get_by_job_id(job_id)
        if not reporte:
            raise HTTPException(status_code=404, detail="Reporte programado no encontrado")
        
        update_data = reporte_update.model_dump(exclude_unset=True)
        
        # Convertir emails a JSON si están en el update
        if 'emails' in update_data and update_data['emails']:
            if isinstance(update_data['emails'], list):
                update_data['emails'] = json.dumps(update_data['emails'])
        
        # Convertir configuración a JSON si está en el update
        if 'configuracion' in update_data and update_data['configuracion']:
            if isinstance(update_data['configuracion'], dict):
                update_data['configuracion'] = json.dumps(update_data['configuracion'])
        
        update_data['fecha_actualizacion'] = datetime.utcnow()
        
        for key, value in update_data.items():
            setattr(reporte, key, value)
        
        self.db.commit()
        self.db.refresh(reporte)
        
        # Convertir de vuelta para la respuesta
        if reporte.emails and isinstance(reporte.emails, str):
            reporte.emails = json.loads(reporte.emails)
        if reporte.configuracion and isinstance(reporte.configuracion, str):
            reporte.configuracion = json.loads(reporte.configuracion)
        
        return reporte
    
    def pausar(self, job_id: str):
        """Pausar un reporte (marcar como inactivo)"""
        return self.update(job_id, ReporteProgramadoUpdate(activo=False))
    
    def reanudar(self, job_id: str):
        """Reanudar un reporte (marcar como activo)"""
        return self.update(job_id, ReporteProgramadoUpdate(activo=True))
    
    def delete(self, job_id: str):
        """Eliminar un reporte programado"""
        reporte = self.repository.get_by_job_id(job_id)
        if not reporte:
            raise HTTPException(status_code=404, detail="Reporte programado no encontrado")
        
        # Eliminar de la BD
        self.db.delete(reporte)
        self.db.commit()
        return True
    
    def update_ultima_ejecucion(self, job_id: str):
        """Actualizar la fecha de última ejecución"""
        return self.repository.update_ultima_ejecucion(job_id, datetime.utcnow())
    
    def update_proxima_ejecucion(self, job_id: str, fecha: Optional[datetime]):
        """Actualizar la fecha de próxima ejecución"""
        return self.repository.update_proxima_ejecucion(job_id, fecha)