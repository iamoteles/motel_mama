from typing import Annotated
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.perfil import PerfilService
from services.auth import AuthService
from schemas.perfil import PerfilCreate, PerfilResponse
from schemas.permiso import PermisoCreate, PermisoResponse
from schemas.usuario import UsuarioResponse
from typing import List
from models.permiso import PermisoDB
import json

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/perfiles", tags=["Perfiles"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.get("", response_model=List[PerfilResponse])
def listar(db: DbSession, current_user: CurrentUser):
    return PerfilService(db).listar()

@router.get("/{perfil_id}", response_model=PerfilResponse)
def obtener(perfil_id: int, db: DbSession, current_user: CurrentUser):
    return PerfilService(db).obtener(perfil_id)

@router.post("", response_model=PerfilResponse)
def crear(data: PerfilCreate, permisos: List[PermisoCreate], db: DbSession, current_user: CurrentUser):
    return PerfilService(db).crear(data, permisos)

@router.put("/{perfil_id}", response_model=PerfilResponse)
def actualizar(perfil_id: int, data: PerfilCreate, permisos: List[PermisoCreate], db: DbSession, current_user: CurrentUser):
    return PerfilService(db).actualizar(perfil_id, data, permisos)

@router.delete("/{perfil_id}", status_code=204)
def eliminar(perfil_id: int, db: DbSession, current_user: CurrentUser):
    PerfilService(db).eliminar(perfil_id)

#--Permisos--
@router.get("/{perfil_id}/permisos", response_model=List[PermisoResponse])
def obtener_permisos(perfil_id: int, db: DbSession, current_user: CurrentUser):
    perms = (
        db.query(PermisoDB)
        .filter(PermisoDB.perfil_id == perfil_id)
        .all()
    )
    # Deserializa acciones
    for p in perms:
        p.acciones = json.loads(p.acciones)
    return perms

@router.put("/{perfil_id}/permisos", response_model=List[PermisoResponse])
def actualizar_permisos(perfil_id: int, permisos: List[PermisoCreate], db: DbSession, current_user: CurrentUser):
    # Borra viejos
    db.query(PermisoDB).filter(PermisoDB.perfil_id == perfil_id).delete()
    # Inserta nuevos
    creados = []
    for p in permisos:
        p.perfil_id = perfil_id  # ← usa la URL, no el body
        p.acciones = json.dumps(p.acciones)
        db_obj = PermisoDB(**p.dict())
        db.add(db_obj)
        creados.append(db_obj)
    db.commit()
    for obj in creados:
        db.refresh(obj)
        obj.acciones = json.loads(obj.acciones)
    return creados