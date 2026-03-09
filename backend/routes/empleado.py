from typing import Annotated
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.empleado import EmpleadoService
from services.auth import AuthService
from schemas.empleado import EmpleadoCreate, EmpleadoUpdate, EmpleadoResponse
from schemas.usuario import UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/empleados", tags=["Empleados"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=EmpleadoResponse, status_code=201)
def crear_empleado(empleado: EmpleadoCreate, db: DbSession, current_user: CurrentUser):
    """Crear un nuevo empleado"""
    service = EmpleadoService(db)
    return service.create(empleado)

@router.get("", response_model=list[EmpleadoResponse])
def listar_empleados(skip: int = 0, limit: int = 100, db: DbSession = None, current_user: CurrentUser = None):
    """Listar todos los empleados"""
    service = EmpleadoService(db)
    return service.get_all(skip, limit)

@router.get("/activos", response_model=list[EmpleadoResponse])
def listar_empleados_activos(db: DbSession, current_user: CurrentUser):
    """Listar solo empleados activos"""
    service = EmpleadoService(db)
    return service.get_activos()

@router.get("/{empleado_id}", response_model=EmpleadoResponse)
def obtener_empleado(empleado_id: int, db: DbSession, current_user: CurrentUser):
    """Obtener un empleado por ID"""
    service = EmpleadoService(db)
    return service.get_by_id(empleado_id)

@router.put("/{empleado_id}", response_model=EmpleadoResponse)
def actualizar_empleado(empleado_id: int, empleado: EmpleadoUpdate, db: DbSession, current_user: CurrentUser):
    """Actualizar un empleado existente"""
    service = EmpleadoService(db)
    return service.update(empleado_id, empleado)

@router.delete("/{empleado_id}", status_code=204)
def eliminar_empleado(empleado_id: int, db: DbSession, current_user: CurrentUser):
    """Eliminar un empleado"""
    service = EmpleadoService(db)
    service.delete(empleado_id)
    return None