from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.alimentar_producto import AlimentarProductoService
from services.auth import AuthService
from schemas.alimentar_producto import (
    AlimentarProductoCreate,
    AlimentarProductoUpdate,
    AlimentarProductoResponse,
    AlimentarProductoConProductoResponse,
    AlimentarProductoFlat,
)
from schemas.usuario import UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/alimentar-productos", tags=["Alimentar Productos"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

# ---------- CRUD básico ----------
@router.post("", response_model=AlimentarProductoResponse, status_code=201)
def crear_alimentar_producto(
    data: AlimentarProductoCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    service = AlimentarProductoService(db)
    return service.create(data)

# ┌──────────────────────────────────────────────────────────────┐
# │  NUEVOS ENDPOINTS  →  ya traen el nombre del producto       │
# └──────────────────────────────────────────────────────────────┘
@router.get(
    "",
    response_model=list[AlimentarProductoConProductoResponse],
    operation_id="listar_alimentar_con_producto",
)
def listar_alimentar_con_producto(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: DbSession = None,
    current_user: CurrentUser = None,
):
    service = AlimentarProductoService(db)
    return service.get_all_with_product_name(skip, limit)


@router.get(
    "/producto/{id_producto}",
    response_model=list[AlimentarProductoConProductoResponse],
    operation_id="obtener_alimentar_por_producto",
)
def obtener_alimentar_por_producto(
    id_producto: int,
    db: DbSession,
    current_user: CurrentUser,
):
    service = AlimentarProductoService(db)
    return service.get_by_producto_with_name(id_producto)

@router.get("/arqueo/{arqueo}", response_model=list[AlimentarProductoFlat])
def listar_alimentar_por_arqueo(
    arqueo: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Listar alimentar-productos de un arqueo específico
    incluyendo el nombre del producto
    """
    service = AlimentarProductoService(db)
    return service.get_all_with_product_name_by_arqueo(arqueo, skip, limit)


# ---------- otros endpoints sin cambios ----------
@router.get("/{alimentar_id}", response_model=AlimentarProductoResponse)
def obtener_alimentar_producto(
    alimentar_id: int, db: DbSession, current_user: CurrentUser
):
    service = AlimentarProductoService(db)
    return service.get_by_id(alimentar_id)


@router.put("/{alimentar_id}", response_model=AlimentarProductoResponse)
def actualizar_alimentar_producto(
    alimentar_id: int,
    data: AlimentarProductoUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    service = AlimentarProductoService(db)
    return service.update(alimentar_id, data)


@router.delete("/{alimentar_id}", status_code=204)
def eliminar_alimentar_producto(
    alimentar_id: int, db: DbSession, current_user: CurrentUser
):
    service = AlimentarProductoService(db)
    service.delete(alimentar_id)
    return None