# ==================== routes/tipo_habitacion.py ====================
from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.tipo_habitacion import TipoHabitacionService
from services.auth import AuthService
from schemas.tipo_habitacion import TipoHabitacionCreate, TipoHabitacionUpdate, TipoHabitacionResponse
from schemas.usuario import UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/tipos-habitacion", tags=["Tipos de Habitación"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=TipoHabitacionResponse, status_code=201)
def crear_tipo_habitacion(tipo_habitacion: TipoHabitacionCreate, db: DbSession, current_user: CurrentUser):
    """
    Crear un nuevo tipo de habitación con precios en formato JSON
    
    Ejemplo de precios JSON:
    {
        "precio_base": 100.00,
        "precio_fin_semana": 150.00,
        "precio_temporada_alta": 200.00,
        "descuento_semanal": 10,
        "descuento_mensual": 20
    }
    """
    service = TipoHabitacionService(db)
    return service.create(tipo_habitacion)

@router.get("", response_model=list[TipoHabitacionResponse])
def listar_tipos_habitacion(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Listar todos los tipos de habitación con paginación"""
    service = TipoHabitacionService(db)
    return service.get_all(skip, limit)

@router.get("/activos", response_model=list[TipoHabitacionResponse])
def listar_tipos_habitacion_activos(db: DbSession, current_user: CurrentUser):
    """Listar solo tipos de habitación activos"""
    service = TipoHabitacionService(db)
    return service.get_activos()

@router.get("/buscar", response_model=list[TipoHabitacionResponse])
def buscar_tipos_habitacion(
    nombre: str = Query(..., min_length=1),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Buscar tipos de habitación por nombre (búsqueda parcial)"""
    service = TipoHabitacionService(db)
    return service.search_by_nombre(nombre)

@router.get("/{tipo_habitacion_id}", response_model=TipoHabitacionResponse)
def obtener_tipo_habitacion(tipo_habitacion_id: int, db: DbSession, current_user: CurrentUser):
    """Obtener un tipo de habitación por ID"""
    service = TipoHabitacionService(db)
    return service.get_by_id(tipo_habitacion_id)

@router.put("/{tipo_habitacion_id}", response_model=TipoHabitacionResponse)
def actualizar_tipo_habitacion(
    tipo_habitacion_id: int,
    tipo_habitacion: TipoHabitacionUpdate,
    db: DbSession,
    current_user: CurrentUser
):
    """Actualizar un tipo de habitación existente"""
    service = TipoHabitacionService(db)
    return service.update(tipo_habitacion_id, tipo_habitacion)

@router.patch("/{tipo_habitacion_id}/desactivar", response_model=TipoHabitacionResponse)
def desactivar_tipo_habitacion(tipo_habitacion_id: int, db: DbSession, current_user: CurrentUser):
    """Desactivar un tipo de habitación (soft delete)"""
    service = TipoHabitacionService(db)
    return service.soft_delete(tipo_habitacion_id)

@router.delete("/{tipo_habitacion_id}", status_code=204)
def eliminar_tipo_habitacion(tipo_habitacion_id: int, db: DbSession, current_user: CurrentUser):
    """Eliminar permanentemente un tipo de habitación"""
    service = TipoHabitacionService(db)
    service.delete(tipo_habitacion_id)
    return None