from typing import Annotated
from fastapi import APIRouter, Depends, Query, Body
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.configuracion import ConfiguracionService
from services.auth import AuthService
from schemas.configuracion import ConfiguracionUpdate, ConfiguracionResponse
from schemas.usuario import UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/configuracion", tags=["Configuración"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.get("", response_model=list[ConfiguracionResponse])
def listar_configuraciones(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Listar todas las configuraciones con paginación
    
    - **skip**: Cantidad de registros a omitir (para paginación)
    - **limit**: Cantidad máxima de registros a devolver
    """
    service = ConfiguracionService(db)
    return service.get_all(skip, limit)

@router.get("/buscar", response_model=list[ConfiguracionResponse])
def buscar_configuraciones(
    clave: str = Query(..., min_length=1, description="Texto a buscar en la clave"),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Buscar configuraciones por clave (búsqueda parcial)"""
    service = ConfiguracionService(db)
    return service.search_by_clave(clave)

@router.get("/clave/{clave}", response_model=ConfiguracionResponse)
def obtener_por_clave(clave: str, db: DbSession, current_user: CurrentUser):
    """
    Obtener una configuración por su clave
    
    - **clave**: Clave única de la configuración
    """
    service = ConfiguracionService(db)
    return service.get_by_clave(clave)

@router.get("/{config_id}", response_model=ConfiguracionResponse)
def obtener_configuracion(config_id: int, db: DbSession, current_user: CurrentUser):
    """
    Obtener una configuración por ID
    
    - **config_id**: ID de la configuración
    """
    service = ConfiguracionService(db)
    return service.get_by_id(config_id)

@router.put("/{config_id}", response_model=ConfiguracionResponse)
def actualizar_configuracion(
    config_id: int,
    configuracion: ConfiguracionUpdate,
    db: DbSession,
    current_user: CurrentUser
):
    """
    Actualizar una configuración existente por ID
    
    - **config_id**: ID de la configuración a actualizar
    - Envía solo los campos que deseas actualizar
    """
    service = ConfiguracionService(db)
    return service.update(config_id, configuracion)

@router.put("/clave/{clave}", response_model=ConfiguracionResponse)
def actualizar_por_clave(
    clave: str,
    valor: str = Body(..., embed=True, description="Nuevo valor para la configuración"),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Actualizar solo el valor de una configuración por su clave
    
    - **clave**: Clave de la configuración
    - **valor**: Nuevo valor
    
    Ejemplo de body: {"valor": "nuevo_valor"}
    """
    service = ConfiguracionService(db)
    return service.update_by_clave(clave, valor)