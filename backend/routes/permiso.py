from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from config.database import get_db
from services.permiso import PermisoService
from schemas.permiso import PermisoCreate, PermisoResponse
from typing import List

router = APIRouter(prefix="/permisos", tags=["Permisos"])

@router.post("", response_model=List[PermisoResponse])
def crear_permisos(lista: List[PermisoCreate], db: Session = Depends(get_db)):
    return PermisoService(db).crear_varios(lista)