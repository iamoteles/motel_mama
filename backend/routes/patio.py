from typing import Annotated, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime
from config.database import get_db
from config.security import TokenDep
from services.patio import PatioService
from services.auth import AuthService
from schemas.patio import PatioCreate, PatioResponse, PatioConProductoResponse
from schemas.usuario import UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/patios", tags=["Patios"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.get("/{arqueo}", response_model=List[PatioConProductoResponse])
def obtener_patios_por_arqueo(arqueo: int, db: DbSession, current_user: CurrentUser):
    """
    Obtener todos los patios de un arqueo específico con información del producto
    
    - **arqueo**: Número del arqueo a consultar
    
    Retorna una lista de patios con información del producto relacionado
    """
    service = PatioService(db)
    return service.get_by_arqueo_with_productos(arqueo)

@router.post("", response_model=PatioResponse, status_code=201)
def crear_patio(patio: PatioCreate, db: DbSession, current_user: CurrentUser):
    """
    Crear un nuevo patio
    
    - **id_producto**: ID del producto relacionado - requerido
    - **cantidad**: Cantidad - requerido
    - **valor**: Valor - requerido
    - **total**: cantidad * valor = total - requerido
    - **arqueo**: Número de arqueo de la tabla arqueo - requerido
    - **fecha_creacion**: Se establece automáticamente
    """
    service = PatioService(db)
    return service.create(patio)

@router.delete("/{patio_id}", status_code=204)
def eliminar_patio(patio_id: int, db: DbSession, current_user: CurrentUser):
    """
    Eliminar permanentemente un patio por ID
    """
    service = PatioService(db)
    service.delete(patio_id)
    return None
