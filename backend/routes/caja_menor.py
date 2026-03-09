from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.caja_menor import CajaMenorService
from schemas.caja_menor import CajaMenorCreate, CajaMenorUpdate, CajaMenorResponse
from schemas.usuario import UsuarioResponse
from services.auth import AuthService
from pydantic import BaseModel
from datetime import date
from fastapi import HTTPException


DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/caja-menor", tags=["Caja Menor"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=CajaMenorResponse, status_code=201)
def crear_caja(caja: CajaMenorCreate, db: DbSession, current_user: CurrentUser):
    service = CajaMenorService(db)
    return service.create(caja)

@router.get("", response_model=list[CajaMenorResponse])
def listar_cajas(
    arqueo: int = Query(..., title="ID de arqueo", ge=1),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    return CajaMenorService(db).get_all_by_arqueo(arqueo)

@router.get("/total", response_model=float)
def total(
    arqueo: int = Query(..., title="ID de arqueo"),
    db: DbSession = None,
    current_user: UsuarioResponse = Depends(get_current_user)
):
    return CajaMenorService(db).get_total(arqueo)

@router.get("/por-fecha", response_model=list[CajaMenorResponse])
def listar_cajas_por_fecha(
    arqueo: int = Query(..., title="ID de arqueo", ge=1),
    fecha_desde: date = Query(..., title="Fecha inicio"),
    fecha_hasta: date = Query(..., title="Fecha fin"),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    if fecha_desde > fecha_hasta:
        raise HTTPException(400, "fecha_desde no puede ser mayor que fecha_hasta")
    return CajaMenorService(db).get_by_fecha(arqueo, fecha_desde, fecha_hasta)

@router.get("/{caja_id}", response_model=CajaMenorResponse)
def obtener_caja(caja_id: int, db: DbSession, current_user: CurrentUser):
    service = CajaMenorService(db)
    return service.get_by_id(caja_id)

@router.put("/{caja_id}", response_model=CajaMenorResponse)
def actualizar_caja(caja_id: int, caja: CajaMenorUpdate, db: DbSession, current_user: CurrentUser):
    service = CajaMenorService(db)
    return service.update(caja_id, caja)

@router.delete("/{caja_id}", status_code=204)
def eliminar_caja(caja_id: int, db: DbSession, current_user: CurrentUser):
    service = CajaMenorService(db)
    service.delete(caja_id)