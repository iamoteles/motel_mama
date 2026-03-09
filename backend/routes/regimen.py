from typing import Annotated
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.regimen import RegimenService
from schemas.regimen import RegimenCreate, RegimenUpdate, RegimenResponse
from schemas.usuario import UsuarioResponse
from services.auth import AuthService

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/regimenes", tags=["Régimenes"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=RegimenResponse, status_code=201)
def crear_regimen(regimen: RegimenCreate, db: DbSession, current_user: CurrentUser):
    service = RegimenService(db)
    return service.create(regimen)

@router.get("", response_model=list[RegimenResponse])
def listar_regimenes(db: DbSession, current_user: CurrentUser):
    service = RegimenService(db)
    return service.get_all()

@router.get("/activos", response_model=list[RegimenResponse])
def listar_regimenes_activos(db: DbSession, current_user: CurrentUser):
    service = RegimenService(db)
    return service.get_activos()

@router.get("/{regimen_id}", response_model=RegimenResponse)
def obtener_regimen(regimen_id: int, db: DbSession, current_user: CurrentUser):
    service = RegimenService(db)
    return service.get_by_id(regimen_id)

@router.put("/{regimen_id}", response_model=RegimenResponse)
def actualizar_regimen(regimen_id: int, regimen: RegimenUpdate, db: DbSession, current_user: CurrentUser):
    service = RegimenService(db)
    return service.update(regimen_id, regimen)

@router.delete("/{regimen_id}", status_code=204)
def eliminar_regimen(regimen_id: int, db: DbSession, current_user: CurrentUser):
    service = RegimenService(db)
    service.delete(regimen_id)