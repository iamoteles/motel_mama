from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from services.proveedor import ProveedorService
from schemas.proveedor import ProveedorCreate, ProveedorUpdate, ProveedorResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/proveedores", tags=["Proveedores"])

@router.post("", response_model=ProveedorResponse, status_code=201)
def crear_proveedor(proveedor: ProveedorCreate, db: DbSession):
    """Crear un nuevo proveedor"""
    service = ProveedorService(db)
    return service.create(proveedor)

@router.get("", response_model=list[ProveedorResponse])
def listar_proveedores(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: DbSession = None
):
    """Listar todos los proveedores con paginación"""
    service = ProveedorService(db)
    return service.get_all(skip, limit)

@router.get("/activos", response_model=list[ProveedorResponse])
def listar_proveedores_activos(db: DbSession):
    """Listar solo proveedores activos"""
    service = ProveedorService(db)
    return service.get_activos()

@router.get("/buscar", response_model=list[ProveedorResponse])
def buscar_por_nombre(
    nombre: str = Query(..., min_length=1),
    db: DbSession = None
):
    """Buscar proveedores por nombre (búsqueda parcial)"""
    service = ProveedorService(db)
    return service.get_by_nombre(nombre)

@router.get("/{proveedor_id}", response_model=ProveedorResponse)
def obtener_proveedor(proveedor_id: int, db: DbSession):
    """Obtener un proveedor específico por ID"""
    service = ProveedorService(db)
    return service.get_by_id(proveedor_id)

@router.put("/{id}", response_model=ProveedorResponse)
def actualizar_proveedor(
    id: int,
    proveedor: ProveedorUpdate,
    db: DbSession
):
    """Actualizar un proveedor existente"""
    service = ProveedorService(db)
    return service.update(id, proveedor)

@router.patch("/{proveedor_id}/activar", response_model=ProveedorResponse)
def activar_proveedor(proveedor_id: int, db: DbSession):
    """Activar un proveedor"""
    service = ProveedorService(db)
    return service.activar_desactivar(proveedor_id, True)

@router.patch("/{proveedor_id}/desactivar", response_model=ProveedorResponse)
def desactivar_proveedor(proveedor_id: int, db: DbSession):
    """Desactivar un proveedor"""
    service = ProveedorService(db)
    return service.activar_desactivar(proveedor_id, False)

@router.delete("/{proveedor_id}", status_code=204)
def eliminar_proveedor(proveedor_id: int, db: DbSession):
    """Eliminar un proveedor permanentemente"""
    service = ProveedorService(db)
    service.delete(proveedor_id)
    return None
