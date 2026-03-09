from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.producto import ProductoService
from services.auth import AuthService
from schemas.producto import ProductoCreate, ProductoUpdate, ProductoResponse, ProductoStockResponse
from schemas.usuario import UsuarioResponse

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/productos", tags=["Productos"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router.post("", response_model=ProductoResponse, status_code=201)
def crear_producto(producto: ProductoCreate, db: DbSession, current_user: CurrentUser):
    """
    Crear un nuevo producto
    
    - **nombre**: Nombre del producto (máx 50 caracteres)
    - **precio**: Precio como string (máx 8 caracteres) ej: "99.99"
    - **iva**: Porcentaje de IVA (0-100)
    - **cantidad**: Cantidad del producto
    - **stock**: Stock disponible
    - **activo**: 1 = activo, 0 = inactivo
    """
    service = ProductoService(db)
    return service.create(producto)

@router.get("", response_model=list[ProductoResponse])
def listar_productos(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Listar todos los productos con paginación (incluye precio con IVA calculado)"""
    service = ProductoService(db)
    return service.get_all(skip, limit)

@router.get("/activos", response_model=list[ProductoResponse])
def listar_productos_activos(db: DbSession, current_user: CurrentUser):
    """Listar solo productos activos con precio con IVA calculado"""
    service = ProductoService(db)
    return service.get_activos()

@router.get("/bajo-stock", response_model=list[ProductoStockResponse])
def productos_bajo_stock(
    limite: int = Query(10, ge=1),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Obtener productos con stock bajo el límite especificado"""
    service = ProductoService(db)
    return service.get_bajo_stock(limite)

@router.get("/sin-stock", response_model=list[ProductoStockResponse])
def productos_sin_stock(db: DbSession, current_user: CurrentUser):
    """Obtener productos sin stock disponible"""
    service = ProductoService(db)
    return service.get_sin_stock()

@router.get("/buscar", response_model=list[ProductoResponse])
def buscar_productos(
    nombre: str = Query(..., min_length=1),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Buscar productos por nombre (búsqueda parcial)"""
    service = ProductoService(db)
    return service.search_by_nombre(nombre)

@router.get("/{producto_id}", response_model=ProductoResponse)
def obtener_producto(producto_id: int, db: DbSession, current_user: CurrentUser):
    """Obtener un producto por ID con precio con IVA calculado"""
    service = ProductoService(db)
    return service.get_by_id(producto_id)

@router.put("/{producto_id}", response_model=ProductoResponse)
def actualizar_producto(
    producto_id: int,
    producto: ProductoUpdate,
    db: DbSession,
    current_user: CurrentUser
):
    """Actualizar un producto existente"""
    service = ProductoService(db)
    return service.update(producto_id, producto)

@router.patch("/{producto_id}/stock/agregar", response_model=ProductoResponse)
def agregar_stock(
    producto_id: int,
    cantidad: int = Query(..., gt=0),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Agregar stock a un producto existente"""
    service = ProductoService(db)
    return service.actualizar_stock(producto_id, cantidad)

@router.patch("/{producto_id}/stock/reducir", response_model=ProductoResponse)
def reducir_stock(
    producto_id: int,
    cantidad: int = Query(..., gt=0),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Reducir stock de un producto (para ventas)"""
    service = ProductoService(db)
    return service.reducir_stock(producto_id, cantidad)

@router.patch("/{producto_id}/desactivar", response_model=ProductoResponse)
def desactivar_producto(producto_id: int, db: DbSession, current_user: CurrentUser):
    """Desactivar un producto (soft delete)"""
    service = ProductoService(db)
    return service.soft_delete(producto_id)

@router.delete("/{producto_id}", status_code=204)
def eliminar_producto(producto_id: int, db: DbSession, current_user: CurrentUser):
    """Eliminar permanentemente un producto"""
    service = ProductoService(db)
    service.delete(producto_id)
    return None

@router.patch("/{producto_id}/cantidad/agregar", response_model=ProductoResponse)
def agregar_cantidad(
    producto_id: int,
    cantidad: int = Query(..., gt=0, description="Cantidad a agregar"),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Agregar cantidad a un producto existente
    
    - **producto_id**: ID del producto
    - **cantidad**: Cantidad a agregar (debe ser mayor a 0)
    """
    service = ProductoService(db)
    return service.actualizar_cantidad(producto_id, cantidad)

@router.patch("/{producto_id}/cantidad/reducir", response_model=ProductoResponse)
def reducir_cantidad(
    producto_id: int,
    cantidad: int = Query(..., gt=0, description="Cantidad a reducir"),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Reducir cantidad de un producto
    
    - **producto_id**: ID del producto
    - **cantidad**: Cantidad a reducir (debe ser mayor a 0)
    
    Retorna error 400 si la cantidad a reducir es mayor que la cantidad actual
    """
    service = ProductoService(db)
    return service.reducir_cantidad(producto_id, cantidad)

