from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from services.resumen_arqueo import ResumenArqueoService

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/resumen-arqueo", tags=["Resumen Arqueo"])

@router.get("/ventas", response_model=float)
def ventas(arqueo: int = Query(...), db: DbSession = None):
    return ResumenArqueoService(db).total_ventas(arqueo)

@router.get("/patio", response_model=float)
def patio(arqueo: int = Query(...), db: DbSession = None):
    return ResumenArqueoService(db).total_patio(arqueo)

@router.get("/egresos", response_model=float)
def egresos(arqueo: int = Query(...), db: DbSession = None):
    return ResumenArqueoService(db).total_egresos(arqueo)

@router.get("/creditos", response_model=float)
def creditos(arqueo: int = Query(...), db: DbSession = None):
    return ResumenArqueoService(db).total_creditos(arqueo)

@router.get("/caja-menor", response_model=float)
def caja_menor(arqueo: int = Query(...), db: DbSession = None):
    return ResumenArqueoService(db).total_caja_menor(arqueo)