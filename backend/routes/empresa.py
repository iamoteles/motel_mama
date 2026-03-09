from typing import Annotated
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.empresa import EmpresaService
from schemas.empresa import EmpresaResponse, EmpresaUpdate
from schemas.usuario import UsuarioResponse
from services.auth import AuthService

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/empresa", tags=["Empresa"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.get("", response_model=EmpresaResponse)
def obtener_empresa(db: DbSession, current_user: CurrentUser):
    service = EmpresaService(db)
    return service.get()

@router.put("", response_model=EmpresaResponse)
def actualizar_empresa(empresa: EmpresaUpdate, db: DbSession, current_user: CurrentUser):
    service = EmpresaService(db)
    return service.update(empresa)