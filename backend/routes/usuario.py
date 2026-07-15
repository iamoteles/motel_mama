from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep, verify_password, get_password_hash
from config.sse_manager import sse_manager  # 🆕
from services.usuario import UsuarioService
from services.auth import AuthService
from schemas.usuario import UsuarioCreate, UsuarioUpdate, UsuarioResponse
from pydantic import BaseModel, Field

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/usuarios", tags=["Usuarios"])

# Schema para cambio de contraseña propia (requiere contraseña actual)
class PasswordUpdate(BaseModel):
    current_password: str
    new_password: str

# Schema para actualización de contraseña por admin (sin contraseña actual)
class PasswordChange(BaseModel):
    new_password: str = Field(..., min_length=6)

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=UsuarioResponse, status_code=201)
def crear_usuario(usuario: UsuarioCreate, db: DbSession):
    service = UsuarioService(db)
    return service.create(usuario)

@router.get("", response_model=list[UsuarioResponse])
def listar_usuarios(skip: int = 0, limit: int = 100, db: DbSession = None, current_user: CurrentUser = None):
    service = UsuarioService(db)
    return service.get_all(skip, limit)

@router.get("/me", response_model=UsuarioResponse)
def obtener_perfil(current_user: CurrentUser):
    return current_user

# 🆕 Lista de usuarios actualmente conectados vía SSE (en tiempo real).
# IMPORTANTE: va antes de "/{usuario_id}" para que FastAPI no intente
# interpretar "conectados" como un usuario_id.
@router.get("/conectados/lista")
def usuarios_conectados(current_user: CurrentUser):
    return sse_manager.get_connected_users()

@router.get("/{usuario_id}", response_model=UsuarioResponse)
def obtener_usuario(usuario_id: int, db: DbSession, current_user: CurrentUser):
    service = UsuarioService(db)
    return service.get_by_id(usuario_id)

@router.put("/{usuario_id}", response_model=UsuarioResponse)
def actualizar_usuario(usuario_id: int, usuario: UsuarioUpdate, db: DbSession, current_user: CurrentUser):
    service = UsuarioService(db)
    return service.update(usuario_id, usuario)

@router.patch("/me/password", response_model=UsuarioResponse)
def cambiar_mi_password(
    password_data: PasswordUpdate,
    db: DbSession,
    current_user: CurrentUser
):
    """
    Cambiar mi propia contraseña (requiere autenticación)
    """
    service = UsuarioService(db)
    usuario_db = service.get_by_id_with_password(current_user.id)
    
    if not verify_password(password_data.current_password, usuario_db.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contraseña actual es incorrecta"
        )
    
    new_password_hash = get_password_hash(password_data.new_password)
    return service.update_password(current_user.id, new_password_hash)


@router.patch("/{usuario_id}/password", response_model=UsuarioResponse)
def actualizar_password_usuario(
    usuario_id: int,
    password_data: PasswordChange,
    db: DbSession,
    current_user: CurrentUser
):
    """
    Actualizar contraseña de cualquier usuario (requiere autenticación)
    
    - No requiere contraseña actual
    - Útil para bloquear acceso de usuario saliente y reasignar cuenta
    """
    service = UsuarioService(db)
    
    new_password_hash = get_password_hash(password_data.new_password)
    return service.update_password(usuario_id, new_password_hash)


@router.delete("/{usuario_id}", status_code=204)
def eliminar_usuario(usuario_id: int, db: DbSession, current_user: CurrentUser):
    service = UsuarioService(db)
    service.delete(usuario_id)
    return None