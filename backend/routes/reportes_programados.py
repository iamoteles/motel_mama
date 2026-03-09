# routes/reportes_programados.py
from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.auth import AuthService
from services.reporte_programado import ReporteProgramadoService
from schemas.usuario import UsuarioResponse
from schemas.reporte_programado import ReporteProgramadoResponse
from apscheduler.schedulers.asyncio import AsyncIOScheduler

# Scheduler global compartido
scheduler = AsyncIOScheduler()

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/reportes-programados", tags=["Reportes Programados"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.get("", response_model=List[ReporteProgramadoResponse])
async def listar_reportes_programados(
    db: DbSession,
    current_user: CurrentUser
):
    """
    Lista TODOS los reportes programados del usuario actual
    """
    try:
        service = ReporteProgramadoService(db)
        reportes_db = service.get_by_usuario(current_user.id)
        
        # Enriquecer con información del scheduler
        reportes_con_info = []
        for reporte in reportes_db:
            # Obtener el job del scheduler
            job = scheduler.get_job(reporte.job_id)
            
            # Si el job existe en el scheduler, actualizar próxima ejecución
            if job and job.next_run_time:
                service.update_proxima_ejecucion(reporte.job_id, job.next_run_time)
                reporte.proxima_ejecucion = job.next_run_time
            
            reportes_con_info.append(reporte)
        
        return reportes_con_info
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{job_id}", response_model=ReporteProgramadoResponse)
async def obtener_reporte_programado(
    job_id: str,
    db: DbSession,
    current_user: CurrentUser
):
    """
    Obtener un reporte programado específico
    """
    try:
        service = ReporteProgramadoService(db)
        reporte = service.get_by_job_id(job_id)
        
        if not reporte:
            raise HTTPException(status_code=404, detail="Reporte no encontrado")
        
        # Verificar que pertenece al usuario
        if reporte.id_usuario != current_user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
        
        # Actualizar con info del scheduler
        job = scheduler.get_job(job_id)
        if job and job.next_run_time:
            service.update_proxima_ejecucion(job_id, job.next_run_time)
            reporte.proxima_ejecucion = job.next_run_time
        
        return reporte
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{job_id}", status_code=204)
async def cancelar_reporte_programado(
    job_id: str,
    db: DbSession,
    current_user: CurrentUser
):
    """
    Cancela un reporte programado específico
    """
    try:
        service = ReporteProgramadoService(db)
        reporte = service.get_by_job_id(job_id)
        
        if not reporte:
            raise HTTPException(status_code=404, detail="Reporte no encontrado")
        
        # Verificar que pertenece al usuario
        if reporte.id_usuario != current_user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
        
        # Eliminar del scheduler si existe
        job = scheduler.get_job(job_id)
        if job:
            scheduler.remove_job(job_id)
        
        # Eliminar de la base de datos
        service.delete(job_id)
        
        return None
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{job_id}/pausar", response_model=ReporteProgramadoResponse)
async def pausar_reporte_programado(
    job_id: str,
    db: DbSession,
    current_user: CurrentUser
):
    """
    Pausa un reporte programado (no se ejecutará hasta que se reanude)
    """
    try:
        service = ReporteProgramadoService(db)
        reporte = service.get_by_job_id(job_id)
        
        if not reporte:
            raise HTTPException(status_code=404, detail="Reporte no encontrado")
        
        # Verificar que pertenece al usuario
        if reporte.id_usuario != current_user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
        
        # Pausar en el scheduler si existe
        job = scheduler.get_job(job_id)
        if job:
            scheduler.pause_job(job_id)
        
        # Marcar como inactivo en la BD
        reporte_actualizado = service.pausar(job_id)
        
        # Actualizar próxima ejecución a None
        service.update_proxima_ejecucion(job_id, None)
        reporte_actualizado.proxima_ejecucion = None
        
        return reporte_actualizado
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{job_id}/reanudar", response_model=ReporteProgramadoResponse)
async def reanudar_reporte_programado(
    job_id: str,
    db: DbSession,
    current_user: CurrentUser
):
    """
    Reanuda un reporte programado que estaba pausado
    """
    try:
        service = ReporteProgramadoService(db)
        reporte = service.get_by_job_id(job_id)
        
        if not reporte:
            raise HTTPException(status_code=404, detail="Reporte no encontrado")
        
        # Verificar que pertenece al usuario
        if reporte.id_usuario != current_user.id:
            raise HTTPException(status_code=403, detail="No autorizado")
        
        # Reanudar en el scheduler si existe
        job = scheduler.get_job(job_id)
        if job:
            scheduler.resume_job(job_id)
            
            # Actualizar próxima ejecución
            if job.next_run_time:
                service.update_proxima_ejecucion(job_id, job.next_run_time)
        
        # Marcar como activo en la BD
        reporte_actualizado = service.reanudar(job_id)
        
        # Obtener próxima ejecución actualizada
        job = scheduler.get_job(job_id)
        if job and job.next_run_time:
            reporte_actualizado.proxima_ejecucion = job.next_run_time
        
        return reporte_actualizado
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Función para inicializar el scheduler con los reportes de la BD al iniciar
def inicializar_scheduler_desde_bd(db: Session):
    """
    Cargar todos los reportes activos de la BD y registrarlos en el scheduler
    Esta función debe llamarse al iniciar la aplicación
    """
    service = ReporteProgramadoService(db)
    reportes_activos = service.get_activos()
    
    for reporte in reportes_activos:
        # Aquí deberás registrar el job en el scheduler
        # La implementación dependerá de tu función de envío de reportes
        # Por ahora solo lo documentamos
        print(f"Reporte programado cargado: {reporte.job_id} - {reporte.tipo_reporte}")
    
    # Iniciar el scheduler si no está corriendo
    if not scheduler.running:
        scheduler.start()
        print("Scheduler iniciado con reportes de la BD")