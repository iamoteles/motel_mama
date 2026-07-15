from typing import Annotated, Optional, List
from fastapi import APIRouter, Depends, Query, Body, HTTPException
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.habitaciones import HabitacionesService
from services.auth import AuthService
from schemas.usuario import UsuarioResponse
from pydantic import BaseModel
from models.habitaciones_eliminadas import HabitacionesEliminadasDB
from repositories.habitaciones_eliminadas import HabitacionesEliminadasRepository
from utils.limpieza_scheduler import limpieza_scheduler
from datetime import datetime, timedelta
import pytz
from config.sse_manager import sse_manager 

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/habitaciones", tags=["Habitaciones_ventas"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.get("/estado")
def obtener_estados_habitaciones(db: DbSession, current_user: CurrentUser):
    """Obtener todas las habitaciones con su estado actual y productos temporales"""
    try:
        service = HabitacionesService(db)
        estados = service.get_all_estados()
        return estados
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ENDPOINT PARA OBTENER ESTADO
@router.get("/{id_habitacion}/estado")
def get_estado_habitacion(
    id_habitacion: int,
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Obtener estado de habitación incluyendo usuario activo
    GET /habitaciones/5/estado
    
    Retorna:
    {
        "id_habitacion": 5,
        "status": "occupied",
        "entry_time": "10:30:00",
        "id_usuario_activo": 3
    }
    """
    try:
        from repositories.estado_habitacion import EstadoHabitacionRepository
        
        repo = EstadoHabitacionRepository(db)
        estado = repo.get_by_habitacion(id_habitacion)
        
        if not estado:
            raise HTTPException(status_code=404, detail="Estado no encontrado")
        
        return {
            "id_habitacion": id_habitacion,
            "status": estado.status,
            "entry_time": estado.entry_time.strftime("%H:%M:%S") if estado.entry_time else None,
            "exit_time": estado.exit_time.strftime("%H:%M:%S") if estado.exit_time else None,
            "id_usuario_activo": estado.id_usuario_activo,
            "amanecida_activa": estado.amanecida_activa,
            "locked_by": estado.locked_by
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{id_habitacion}/ocupar/{id_usuario}")
def ocupar_habitacion(
    id_habitacion: int, 
    id_usuario: int,
    reserva_id: Optional[int] = Query(None),
    ignorar_reserva: bool = Query(False),
    db: DbSession = None, 
    current_user: CurrentUser = None
):
    """Marcar una habitación como ocupada y guardar usuario"""
    try:
        service = HabitacionesService(db)
        return service.ocupar_habitacion(id_habitacion, id_usuario, reserva_id, ignorar_reserva)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{id_habitacion}/ocupar-reserva/{id_usuario}")
def ocupar_habitacion_con_reserva(
    id_habitacion: int,
    id_usuario: int,
    reserva_id: Optional[int] = Query(None),
    ignorar_reserva: bool = Query(False),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Ocupar una habitacion usando una reserva o ignorando el aviso."""
    try:
        service = HabitacionesService(db)
        return service.ocupar_habitacion(id_habitacion, id_usuario, reserva_id, ignorar_reserva)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{id_habitacion}/estado")
def actualizar_estado_habitacion(
    id_habitacion: int,
    status: str = Query(..., description="Estado: available, occupied, cleaning"),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Actualizar el estado de una habitación
    🆕 CON SCHEDULER: Si pasa a 'cleaning', programa liberación automática
    """
    if status not in ['available', 'occupied', 'cleaning']:
        raise HTTPException(status_code=400, detail="Estado inválido")
    
    try:
        service = HabitacionesService(db)
        resultado = service.actualizar_estado(id_habitacion, status)
        
        # 🆕 SI PASA A LIMPIEZA, PROGRAMAR LIBERACIÓN AUTOMÁTICA
        if status == 'cleaning':
            # Obtener tiempo de limpieza de configuración o usar default
            tiempo_limpieza = obtener_tiempo_limpieza_configurado(db)
            
            limpieza_scheduler.programar_limpieza_habitacion(
                habitacion_id=id_habitacion,
                tiempo_limpieza_minutos=tiempo_limpieza
            )
            
            print(f"⏰ Habitación {id_habitacion} programada para liberarse en {tiempo_limpieza} minutos")
        
        # 🆕 SI PASA A DISPONIBLE MANUALMENTE, CANCELAR JOB SI EXISTE
        elif status == 'available':
            job_id = f"limpieza_habitacion_{id_habitacion}"
            if limpieza_scheduler.scheduler.get_job(job_id):
                limpieza_scheduler.scheduler.remove_job(job_id)
                print(f"🗑️ Job de limpieza cancelado para habitación {id_habitacion}")
        
        return resultado
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def obtener_tiempo_limpieza_configurado(db: Session) -> int:
    """
    Obtener tiempo de limpieza desde configuración en BD
    Si no existe, retorna valor por defecto
    """
    try:
        # 🔧 AJUSTA ESTO SEGÚN TU TABLA DE CONFIGURACIÓN
        from repositories.configuracion import ConfiguracionRepository
        from models.configuracion import ConfiguracionDB
        
        config_repo = ConfiguracionRepository(ConfiguracionDB, db)
        config = config_repo.get_all()
        
        if config and len(config) > 0:
            # Buscar el tiempo de limpieza en tu configuración
            tiempo = getattr(config[0], 'tiempo_limpieza', 5)
            return int(tiempo) if tiempo else 5
        
    except Exception as e:
        print(f"⚠️ No se pudo obtener tiempo de configuración: {e}")
    
    # Valor por defecto: 5 minutos
    return 5

@router.get("/{id_habitacion}/productos")
def obtener_productos_temporales(id_habitacion: int, db: DbSession, current_user: CurrentUser):
    """Obtener productos agregados pero no facturados de una habitación"""
    try:
        service = HabitacionesService(db)
        return service.get_productos_temp(id_habitacion)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{id_habitacion}/productos")
def guardar_productos_temporales(
    id_habitacion: int,
    productos: List[dict] = Body(...),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Guardar productos temporalmente (botón Guardar)"""
    try:
        service = HabitacionesService(db)
        return service.guardar_productos_temp(id_habitacion, productos)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{id_habitacion}/productos")
def limpiar_productos_temporales(id_habitacion: int, db: DbSession, current_user: CurrentUser):
    """Limpiar productos temporales de una habitación"""
    try:
        service = HabitacionesService(db)
        from repositories.habitacion_producto_temp import HabitacionProductoTempRepository
        from models.habitacion_producto_temp import HabitacionProductoTempDB
        
        repo = HabitacionProductoTempRepository(HabitacionProductoTempDB, db)
        repo.delete_by_habitacion(id_habitacion)
        db.commit()
        
        return {"message": "Productos eliminados exitosamente"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

#*****************************************************    
#**********Amanecida de las habitaciones**************
#*****************************************************
    
@router.put("/{id_habitacion}/amanecida")
def amanecida_switch(
    id_habitacion: int,
    amanecida_activa: int = Query(..., ge=0, le=1),
    amanecida_precio: str = Query(...),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Activar/desactivar amanecida en la habitación.
    """
    from services.habitaciones import HabitacionesService
    try:
        service = HabitacionesService(db)
        if amanecida_activa == 1:
            try:
                precio = float(amanecida_precio)
            except ValueError:
                raise HTTPException(status_code=400, detail="precio inválido")
            return service.guardarAmanecida(id_habitacion, precio)
        else:
            return service.eliminarAmanecida(id_habitacion)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@router.get("/{id_habitacion}/amanecida")
def obtener_amanecida(
    id_habitacion: int,
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Obtener estado actual de amanecida de una habitación"""
    from services.habitaciones import HabitacionesService
    try:
        service = HabitacionesService(db)
        return service.obtenerAmanecida(id_habitacion)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
#*****************************************************    
#********** Habitaciones Eliminadas ******************
#*****************************************************

class HabitacionEliminadaCreate(BaseModel):
    id_habitacion: int
    minutos: int
    arqueo: int

@router.post("/eliminadas")
def crear_habitacion_eliminada(
    data: HabitacionEliminadaCreate,
    db: DbSession,
    current_user: CurrentUser
):
    """Crear un registro de habitación eliminada."""
    try:
        from repositories.habitacion import HabitacionRepository
        from models.habitacion import HabitacionDB
        
        habitacion_repo = HabitacionRepository(HabitacionDB, db)
        habitacion = habitacion_repo.get_by_id(data.id_habitacion)
        
        if not habitacion:
            raise HTTPException(status_code=404, detail="Habitación no encontrada")
        
        repo = HabitacionesEliminadasRepository(db)
        nuevo_registro = HabitacionesEliminadasDB(
            id_habitacion=data.id_habitacion,
            minutos=data.minutos,
            arqueo=data.arqueo
        )
        
        db.add(nuevo_registro)
        db.commit()
        db.refresh(nuevo_registro)
        
        return {
            "id": nuevo_registro.id,
            "id_habitacion": nuevo_registro.id_habitacion,
            "minutos": nuevo_registro.minutos,
            "arqueo": nuevo_registro.arqueo,
            "fecha_creacion": nuevo_registro.fecha_creacion.strftime("%Y-%m-%d %H:%M:%S")
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/eliminadas/{arqueo}")
def obtener_habitaciones_eliminadas_por_arqueo(
    arqueo: int,
    db: DbSession,
    current_user: CurrentUser
):
    """Obtener todas las habitaciones eliminadas por número de arqueo."""
    try:
        repo = HabitacionesEliminadasRepository(db)
        registros = repo.get_by_arqueo(arqueo)
        
        result = []
        for reg in registros:
            nombre_habitacion = reg.habitacion.nombre if reg.habitacion else "Desconocida"
            
            result.append({
                "id": reg.id,
                "id_habitacion": reg.id_habitacion,
                "nombre_habitacion": nombre_habitacion,
                "minutos": reg.minutos,
                "arqueo": reg.arqueo,
                "fecha_creacion": reg.fecha_creacion.strftime("%Y-%m-%d %H:%M:%S") if reg.fecha_creacion else None
            })
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

#*****************************************************    
#********** Liberar Habitaciones en Limpieza *********
#*****************************************************

@router.post("/limpiezas/liberar")
def liberar_habitaciones_limpieza(db: DbSession, current_user: CurrentUser):
    """
    🆕 ACTUALIZADO: Liberar todas las habitaciones en limpieza
    usando el scheduler para notificar vía SSE
    """
    try:
        resultado = limpieza_scheduler.liberar_todas_limpiezas()
        return resultado
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

#*****************************************************    
#********** Bloquear, desbloquear habitación *********
#*****************************************************
# 🆕 ENDPOINT: Bloquear habitación (abrir modal)
@router.post("/{id_habitacion}/lock")
def bloquear_habitacion(
    id_habitacion: int,
    user_email: str = Query(..., description="Email del usuario que bloquea"),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Bloquear habitación cuando un usuario abre el modal de facturación
    """
    try:
        from repositories.estado_habitacion import EstadoHabitacionRepository
        
        estado_repo = EstadoHabitacionRepository(db)
        estado = estado_repo.get_by_habitacion(id_habitacion)
        
        if not estado:
            raise HTTPException(status_code=404, detail="Habitación no encontrada")
        
        # Verificar si ya está bloqueada por otro usuario
        if estado.locked_by and estado.locked_by != user_email:
            # Verificar que el bloqueo no sea muy viejo (más de 5 minutos)
            if estado.locked_at:
                bogota_tz = pytz.timezone("America/Bogota")
                now = datetime.now(bogota_tz)
                locked_at_aware = estado.locked_at.replace(tzinfo=bogota_tz) if estado.locked_at.tzinfo is None else estado.locked_at
                
                tiempo_bloqueado = (now - locked_at_aware).total_seconds() / 60
                
                if tiempo_bloqueado < 5:  # Menos de 5 minutos
                    raise HTTPException(
                        status_code=423,  # 423 Locked
                        detail={
                            "message": "Habitación bloqueada por otro usuario",
                            "locked_by": estado.locked_by,
                            "locked_at": estado.locked_at.isoformat()
                        }
                    )
        
        # Bloquear habitación
        bogota_tz = pytz.timezone("America/Bogota")
        estado.locked_by = user_email
        estado.locked_at = datetime.now(bogota_tz)
        
        db.commit()
        db.refresh(estado)
        
        # 🆕 NOTIFICAR VÍA SSE
        sse_manager.broadcast_sync(
            event="room:locked",
            data={
                "roomId": id_habitacion,
                "locked_by": user_email,
                "locked_at": estado.locked_at.isoformat(),
                "timestamp": datetime.now(bogota_tz).isoformat()
            }
        )
        
        print(f"🔒 Habitación {id_habitacion} bloqueada por {user_email}")
        
        return {
            "success": True,
            "message": "Habitación bloqueada",
            "locked_by": user_email,
            "locked_at": estado.locked_at.isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        print(f"❌ Error bloqueando habitación: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# 🆕 ENDPOINT: Desbloquear habitación (cerrar modal)
@router.delete("/{id_habitacion}/lock")
def desbloquear_habitacion(
    id_habitacion: int,
    user_email: str = Query(..., description="Email del usuario que desbloquea"),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Desbloquear habitación cuando un usuario cierra el modal
    """
    try:
        from repositories.estado_habitacion import EstadoHabitacionRepository
        
        estado_repo = EstadoHabitacionRepository(db)
        estado = estado_repo.get_by_habitacion(id_habitacion)
        
        if not estado:
            raise HTTPException(status_code=404, detail="Habitación no encontrada")
        
        # Solo puede desbloquear quien bloqueó
        if estado.locked_by and estado.locked_by != user_email:
            raise HTTPException(
                status_code=403,
                detail="Solo el usuario que bloqueó puede desbloquear"
            )
        
        # Desbloquear
        estado.locked_by = None
        estado.locked_at = None
        
        db.commit()
        
        # 🆕 NOTIFICAR VÍA SSE
        bogota_tz = pytz.timezone("America/Bogota")
        sse_manager.broadcast_sync(
            event="room:unlocked",
            data={
                "roomId": id_habitacion,
                "unlocked_by": user_email,
                "timestamp": datetime.now(bogota_tz).isoformat()
            }
        )
        
        print(f"🔓 Habitación {id_habitacion} desbloqueada por {user_email}")
        
        return {
            "success": True,
            "message": "Habitación desbloqueada"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        print(f"❌ Error desbloqueando habitación: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# 🆕 ENDPOINT: Verificar estado de bloqueo
@router.get("/{id_habitacion}/lock")
def verificar_bloqueo(
    id_habitacion: int,
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Verificar si una habitación está bloqueada
    """
    try:
        from repositories.estado_habitacion import EstadoHabitacionRepository
        
        estado_repo = EstadoHabitacionRepository(db)
        estado = estado_repo.get_by_habitacion(id_habitacion)
        
        if not estado:
            raise HTTPException(status_code=404, detail="Habitación no encontrada")
        
        return {
            "is_locked": bool(estado.locked_by),
            "locked_by": estado.locked_by,
            "locked_at": estado.locked_at.isoformat() if estado.locked_at else None
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# 🆕 ENDPOINT: Limpiar bloqueos huérfanos (para mantenimiento)
@router.post("/limpiezas/bloqueos")
def limpiar_bloqueos_huerfanos(
    minutos: int = Query(5, description="Minutos de antigüedad para considerar huérfano"),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Limpiar bloqueos de más de X minutos (por si alguien cierra navegador sin desbloquear)
    """
    try:
        from models.estado_habitacion import EstadoHabitacionDB
        
        bogota_tz = pytz.timezone("America/Bogota")
        now = datetime.now(bogota_tz)
        limite = now - timedelta(minutes=minutos)
        
        # Buscar bloqueos antiguos
        bloqueos_viejos = db.query(EstadoHabitacionDB).filter(
            EstadoHabitacionDB.locked_by.isnot(None),
            EstadoHabitacionDB.locked_at < limite
        ).all()
        
        liberados = 0
        for estado in bloqueos_viejos:
            habitacion_id = estado.id_habitacion
            locked_by = estado.locked_by
            
            estado.locked_by = None
            estado.locked_at = None
            
            liberados += 1
            
            # Notificar
            sse_manager.broadcast_sync(
                event="room:unlocked",
                data={
                    "roomId": habitacion_id,
                    "unlocked_by": "sistema_automatico",
                    "reason": "bloqueo_huerfano",
                    "timestamp": now.isoformat()
                }
            )
            
            print(f"🧹 Bloqueo huérfano limpiado: Habitación {habitacion_id} (era de {locked_by})")
        
        db.commit()
        
        return {
            "success": True,
            "message": f"{liberados} bloqueos huérfanos limpiados",
            "liberados": liberados
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))