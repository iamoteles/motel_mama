# routes/gastos_proveedores.py
from typing import Annotated, List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.auth import AuthService
from services.gastos_proveedores import GastosProveedoresService
from schemas.gastos_proveedores import GastosProveedoresCreate, GastosProveedoresResponse
from schemas.gastos_proveedores import GastosProveedoresDetalladoResponse
from schemas.usuario import UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/gastos-proveedores", tags=["Gastos Proveedores"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=GastosProveedoresResponse, status_code=201)
def crear(gasto: GastosProveedoresCreate, db: DbSession, current_user: CurrentUser):
    return GastosProveedoresService(db).create(gasto)

@router.post("/con-productos", response_model=GastosProveedoresResponse, status_code=201)
def crear_gasto_con_productos(
    data: dict,
    db: DbSession,
    current_user: CurrentUser
):
    service = GastosProveedoresService(db)
    return service.crear_con_productos(data)

@router.get("", response_model=List[GastosProveedoresResponse])
def listar(
    db: DbSession,
    current_user: CurrentUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1),
    arqueo: int | None = Query(None)
):
    svc = GastosProveedoresService(db)
    return svc.get_by_arqueo(arqueo) if arqueo else svc.get_all(skip, limit)

@router.get("/{id}/detalle", response_model=List[GastosProveedoresDetalladoResponse])
def obtener_detalle(id: int, db: DbSession, current_user: CurrentUser):
    svc = GastosProveedoresService(db)
    return svc.get_detalle_by_gasto(id)

@router.delete("/{id}", status_code=204)
def eliminar(id: int, db: DbSession, current_user: CurrentUser):
    GastosProveedoresService(db).delete(id)