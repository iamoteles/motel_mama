# routes/gastos_empleados.py
from typing import Annotated, List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.auth import AuthService
from services.gastos_empleados import GastosEmpleadosService
from schemas.gastos_empleados import GastosEmpleadosCreate, GastosEmpleadosResponse
from schemas.usuario import UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/gastos-empleados", tags=["Gastos Empleados"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=GastosEmpleadosResponse, status_code=201)
def crear(gasto: GastosEmpleadosCreate, db: DbSession, current_user: CurrentUser):
    return GastosEmpleadosService(db).create(gasto)

@router.get("", response_model=List[GastosEmpleadosResponse])
def listar(
    db: DbSession,
    current_user: CurrentUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1),
    arqueo: int | None = Query(None)
):
    svc = GastosEmpleadosService(db)
    return svc.get_by_arqueo(arqueo) if arqueo else svc.get_all(skip, limit)

@router.delete("/{id}", status_code=204)
def eliminar(id: int, db: DbSession, current_user: CurrentUser):
    GastosEmpleadosService(db).delete(id)