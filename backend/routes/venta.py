from typing import Annotated, Optional
from fastapi import APIRouter, Depends, Query, Body
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.venta import VentaService
from services.auth import AuthService
from schemas.usuario import UsuarioResponse
from datetime import datetime

DbSession = Annotated[Session, Depends(get_db)]
router_venta = APIRouter(prefix="/ventas", tags=["Ventas"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

@router_venta.post("/facturar")
def facturar_habitacion(
    data: dict = Body(...),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Generar factura y guardar venta
    
    Body ejemplo:
    {
        "id_habitacion": 1,
        "entryTime": "14:23:45",
        "exitTime": "16:45:30",
        "duration": 142,
        "hourlyRate": 40000,
        "products": [
            {
                "code": "001",
                "description": "Coca Cola",
                "quantity": 2,
                "price": 3000
            }
        ]
    }
    """
    
    # Si no viene en data, usar current_user
    if 'id_usuario' not in data and current_user:
        data['id_usuario'] = current_user.id
    
    service = VentaService(db)
    return service.facturar(data)

@router_venta.get("")
def listar_ventas(
    fecha_inicio: Optional[str] = Query(None),
    fecha_fin: Optional[str] = Query(None),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Obtener historial de ventas con filtro opcional por fechas"""
    service = VentaService(db)
    
    fi = datetime.fromisoformat(fecha_inicio) if fecha_inicio else None
    ff = datetime.fromisoformat(fecha_fin) if fecha_fin else None
    
    return service.get_ventas(fi, ff)

@router_venta.get("/{id_venta}/detalle")
def obtener_detalle_venta(id_venta: int, db: DbSession, current_user: CurrentUser):
    """Obtener detalle completo de una venta con sus productos"""
    service = VentaService(db)
    return service.get_venta_detalle(id_venta)

@router_venta.get("/por-arqueo/{arqueo}")
def listar_ventas_por_arqueo(
    arqueo: int,
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Obtener ventas filtradas por número de arqueo, ordenadas por ID"""
    service = VentaService(db)
    return service.get_ventas_by_arqueo(arqueo)
