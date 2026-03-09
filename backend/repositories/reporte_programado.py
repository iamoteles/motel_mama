# repositories/reporte_programado.py
from repositories.base import BaseRepository
from models.reporte_programado import ReporteProgramadoDB
from typing import List, Optional
from datetime import datetime

class ReporteProgramadoRepository(BaseRepository[ReporteProgramadoDB]):
    
    def get_by_usuario(self, id_usuario: int) -> List[ReporteProgramadoDB]:
        """Obtener todos los reportes programados de un usuario"""
        return self.db.query(ReporteProgramadoDB).filter(
            ReporteProgramadoDB.id_usuario == id_usuario
        ).all()
    
    def get_by_job_id(self, job_id: str) -> Optional[ReporteProgramadoDB]:
        """Obtener un reporte programado por su job_id"""
        return self.db.query(ReporteProgramadoDB).filter(
            ReporteProgramadoDB.job_id == job_id
        ).first()
    
    def get_by_tipo(self, tipo_reporte: str) -> List[ReporteProgramadoDB]:
        """Obtener reportes programados por tipo"""
        return self.db.query(ReporteProgramadoDB).filter(
            ReporteProgramadoDB.tipo_reporte == tipo_reporte
        ).all()
    
    def get_activos(self) -> List[ReporteProgramadoDB]:
        """Obtener todos los reportes activos"""
        return self.db.query(ReporteProgramadoDB).filter(
            ReporteProgramadoDB.activo == True
        ).all()
    
    def update_ultima_ejecucion(self, job_id: str, fecha: datetime):
        """Actualizar la fecha de última ejecución"""
        reporte = self.get_by_job_id(job_id)
        if reporte:
            reporte.ultima_ejecucion = fecha
            self.db.commit()
            self.db.refresh(reporte)
        return reporte
    
    def update_proxima_ejecucion(self, job_id: str, fecha: Optional[datetime]):
        """Actualizar la fecha de próxima ejecución"""
        reporte = self.get_by_job_id(job_id)
        if reporte:
            reporte.proxima_ejecucion = fecha
            self.db.commit()
            self.db.refresh(reporte)
        return reporte