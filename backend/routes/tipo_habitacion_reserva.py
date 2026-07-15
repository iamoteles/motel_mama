from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.tipo_habitacion_reserva import TipoHabitacionReservaService
from services.auth import AuthService
from schemas.tipo_habitacion_reserva import (
    TipoHabitacionReservaCreate, TipoHabitacionReservaUpdate, TipoHabitacionReservaResponse
)
from schemas.usuario import UsuarioResponse

DbSession   = Annotated[Session, Depends(get_db)]
router      = APIRouter(prefix="/tipo-habitacion-reserva", tags=["Tipo Habitación Reserva"])


def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    return AuthService(db).get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]


@router.post("", response_model=TipoHabitacionReservaResponse, status_code=201)
def crear(tipo: TipoHabitacionReservaCreate, db: DbSession, current_user: CurrentUser):
    """
    Crear tipo de habitación para reservas.
    - **tipo_habitacion_id**: ID del tipo_habitacion existente
    - **precios**: JSON `{"68": 20000, "128": 25000}` (minutos: precio)
    """
    return TipoHabitacionReservaService(db).create(tipo)


@router.get("", response_model=list[TipoHabitacionReservaResponse])
def listar(
    db: DbSession,
    current_user: CurrentUser,
    skip:  int = Query(default=0,    ge=0),
    limit: int = Query(default=1000, ge=1, le=1000),
):
    return TipoHabitacionReservaService(db).get_all(skip, limit)


@router.get("/activos", response_model=list[TipoHabitacionReservaResponse])
def listar_activos(db: DbSession, current_user: CurrentUser):
    return TipoHabitacionReservaService(db).get_activos()


@router.get("/{tipo_id}", response_model=TipoHabitacionReservaResponse)
def obtener(tipo_id: int, db: DbSession, current_user: CurrentUser):
    return TipoHabitacionReservaService(db).get_by_id(tipo_id)


@router.put("/{tipo_id}", response_model=TipoHabitacionReservaResponse)
def actualizar(tipo_id: int, tipo: TipoHabitacionReservaUpdate, db: DbSession, current_user: CurrentUser):
    return TipoHabitacionReservaService(db).update(tipo_id, tipo)


@router.patch("/{tipo_id}/desactivar", response_model=TipoHabitacionReservaResponse)
def desactivar(tipo_id: int, db: DbSession, current_user: CurrentUser):
    return TipoHabitacionReservaService(db).soft_delete(tipo_id)


@router.delete("/{tipo_id}", status_code=204)
def eliminar(tipo_id: int, db: DbSession, current_user: CurrentUser):
    TipoHabitacionReservaService(db).delete(tipo_id)
    return None