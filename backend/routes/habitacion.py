# ==================== routes/habitacion.py ====================
from typing import Annotated, List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.habitacion import HabitacionService
from services.auth import AuthService
from schemas.habitacion import HabitacionCreate, HabitacionUpdate, HabitacionResponse
from schemas.usuario import UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/habitacion", tags=["Habitacion"])

# Dependencia para obtener el usuario actual (reutilizada de tu código)
def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=HabitacionResponse, status_code=201)
def crear_habitacion(
    habitacion: HabitacionCreate,
    db: DbSession,
    current_user: CurrentUser
):
    """Crea una nueva habitación."""

    # Para depurar, puedes imprimir lo que llega justo aquí:
    print("=====================================")
    print("Datos recibidos en la API:")
    print(habitacion.model_dump_json(indent=2)) # Imprime el JSON que llegó
    print("=====================================")
    
    service = HabitacionService(db)
    return service.create(habitacion)

@router.get("", response_model=List[HabitacionResponse])
def listar_habitaciones(
    db: DbSession,
    current_user: CurrentUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1)
):
    """Lista todas las habitaciones con el nombre de su tipo."""
    service = HabitacionService(db)
    return service.get_all(skip, limit)

@router.get("/activos", response_model=List[HabitacionResponse])
def listar_habitaciones_activas(db: DbSession, current_user: CurrentUser):
    """Lista solo las habitaciones activas con el nombre de su tipo."""
    service = HabitacionService(db)
    return service.get_activos()

@router.get("/{habitacion_id}", response_model=HabitacionResponse)
def obtener_habitacion(
    habitacion_id: int,
    db: DbSession,
    current_user: CurrentUser
):
    """Obtiene una habitación por su ID, incluyendo el nombre de su tipo."""
    service = HabitacionService(db)
    return service.get_by_id(habitacion_id)

@router.put("/{habitacion_id}", response_model=HabitacionResponse)
def actualizar_habitacion(
    habitacion_id: int,
    habitacion: HabitacionUpdate,
    db: DbSession,
    current_user: CurrentUser
):
    """Actualiza una habitación existente."""
    service = HabitacionService(db)
    return service.update(habitacion_id, habitacion)

@router.patch("/{habitacion_id}/desactivar", response_model=HabitacionResponse)
def desactivar_habitacion(
    habitacion_id: int,
    db: DbSession,
    current_user: CurrentUser
):
    """Desactiva una habitación (soft delete)."""
    service = HabitacionService(db)
    return service.soft_delete(habitacion_id)

@router.delete("/{habitacion_id}", status_code=204)
def eliminar_habitacion(
    habitacion_id: int,
    db: DbSession,
    current_user: CurrentUser
):
    """Elimina permanentemente una habitación."""
    service = HabitacionService(db)
    service.delete(habitacion_id)
    return None