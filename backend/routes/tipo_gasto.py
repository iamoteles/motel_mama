from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.tipo_gasto import TipoGastoService
from services.auth import AuthService
from schemas.tipo_gasto import TipoGastoCreate, TipoGastoUpdate, TipoGastoResponse
from schemas.usuario import UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/tipos-gasto", tags=["Tipos de Gasto"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=TipoGastoResponse, status_code=201)
def crear_tipo_gasto(tipo_gasto: TipoGastoCreate, db: DbSession, current_user: CurrentUser):
    """
    Crear un nuevo tipo de gasto
    
    - **nombre**: Nombre del tipo de gasto (máx 50 caracteres)
    - **activo**: 1 = activo, 0 = inactivo
    """
    service = TipoGastoService(db)
    return service.create(tipo_gasto)

@router.get("", response_model=list[TipoGastoResponse])
def listar_tipos_gasto(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Listar todos los tipos de gasto con paginación"""
    service = TipoGastoService(db)
    return service.get_all(skip, limit)

@router.get("/activos", response_model=list[TipoGastoResponse])
def listar_tipos_gasto_activos(db: DbSession, current_user: CurrentUser):
    """Listar solo tipos de gasto activos"""
    service = TipoGastoService(db)
    return service.get_activos()

@router.get("/buscar", response_model=list[TipoGastoResponse])
def buscar_tipos_gasto(
    nombre: str = Query(..., min_length=1),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Buscar tipos de gasto por nombre (búsqueda parcial)"""
    service = TipoGastoService(db)
    return service.search_by_nombre(nombre)

@router.get("/{tipo_gasto_id}", response_model=TipoGastoResponse)
def obtener_tipo_gasto(tipo_gasto_id: int, db: DbSession, current_user: CurrentUser):
    """Obtener un tipo de gasto por ID"""
    service = TipoGastoService(db)
    return service.get_by_id(tipo_gasto_id)

@router.put("/{tipo_gasto_id}", response_model=TipoGastoResponse)
def actualizar_tipo_gasto(
    tipo_gasto_id: int,
    tipo_gasto: TipoGastoUpdate,
    db: DbSession,
    current_user: CurrentUser
):
    """Actualizar un tipo de gasto existente"""
    service = TipoGastoService(db)
    return service.update(tipo_gasto_id, tipo_gasto)

@router.patch("/{tipo_gasto_id}/desactivar", response_model=TipoGastoResponse)
def desactivar_tipo_gasto(tipo_gasto_id: int, db: DbSession, current_user: CurrentUser):
    """Desactivar un tipo de gasto (soft delete)"""
    service = TipoGastoService(db)
    return service.soft_delete(tipo_gasto_id)

@router.delete("/{tipo_gasto_id}", status_code=204)
def eliminar_tipo_gasto(tipo_gasto_id: int, db: DbSession, current_user: CurrentUser):
    """Eliminar permanentemente un tipo de gasto"""
    service = TipoGastoService(db)
    service.delete(tipo_gasto_id)
    return None

# ==================== Actualizar main.py ====================
# Agregar esta línea en la sección de imports:
# from routes import producto, usuario, auth, empleado, tipo_habitacion, tipo_gasto

# Agregar esta línea después de incluir los otros routers:
# app.include_router(tipo_gasto.router)