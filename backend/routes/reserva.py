from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from datetime import date
from config.database import get_db
from config.security import TokenDep
from services.reserva import ReservaService
from services.auth import AuthService
from schemas.reserva import ReservaCreate, ReservaUpdate, ReservaResponse
from schemas.usuario import UsuarioResponse

DbSession   = Annotated[Session, Depends(get_db)]
router      = APIRouter(prefix="/reservas", tags=["Reservas"])


def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    return AuthService(db).get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]


@router.post("", response_model=ReservaResponse, status_code=201)
def crear(reserva: ReservaCreate, db: DbSession, current_user: CurrentUser):
    return ReservaService(db).create(reserva)


@router.get("", response_model=list[ReservaResponse])
def listar(
    db: DbSession,
    current_user: CurrentUser,
    skip:  int = Query(default=0,    ge=0),
    limit: int = Query(default=1000, ge=1, le=1000),
):
    return ReservaService(db).get_all(skip, limit)


@router.get("/estado/{estado}", response_model=list[ReservaResponse])
def por_estado(estado: str, db: DbSession, current_user: CurrentUser):
    return ReservaService(db).get_by_estado(estado)


@router.get("/fecha/{fecha}", response_model=list[ReservaResponse])
def por_fecha(fecha: date, db: DbSession, current_user: CurrentUser):
    return ReservaService(db).get_by_fecha(fecha)


@router.get("/proximas/tipo-habitacion/{tipo_habitacion_id}", response_model=list[ReservaResponse])
def proximas_por_tipo(tipo_habitacion_id: int, db: DbSession, current_user: CurrentUser):
    return ReservaService(db).get_reservas_proximas_por_tipo(tipo_habitacion_id)


# 🆕 Suma de valor_pagado de reservas por arqueo, para el cierre de caja.
# Valida el arqueo recibido (el del localStorage) contra el arqueo activo en BD.
@router.get("/total-pagado/arqueo/{arqueo}")
def total_pagado_por_arqueo(arqueo: int, db: DbSession, current_user: CurrentUser):
    return ReservaService(db).get_total_valor_pagado_por_arqueo(arqueo)


@router.get("/buscar", response_model=list[ReservaResponse])
def buscar(
    db: DbSession,
    current_user: CurrentUser,
    nombre: str = Query(..., min_length=1),
):
    return ReservaService(db).search_by_cliente(nombre)


@router.get("/{reserva_id}", response_model=ReservaResponse)
def obtener(reserva_id: int, db: DbSession, current_user: CurrentUser):
    return ReservaService(db).get_by_id(reserva_id)


@router.put("/{reserva_id}", response_model=ReservaResponse)
def actualizar(reserva_id: int, reserva: ReservaUpdate, db: DbSession, current_user: CurrentUser):
    return ReservaService(db).update(reserva_id, reserva)


@router.patch("/{reserva_id}/finalizar", response_model=ReservaResponse)
def finalizar(reserva_id: int, db: DbSession, current_user: CurrentUser):
    return ReservaService(db).finalizar(reserva_id)


@router.delete("/{reserva_id}", status_code=204)
def eliminar(reserva_id: int, db: DbSession, current_user: CurrentUser):
    ReservaService(db).delete(reserva_id)
    return None