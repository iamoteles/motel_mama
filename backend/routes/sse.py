# routes/sse.py
# Router para Server-Sent Events - Agregar a tu proyecto

from typing import Annotated, Optional
from fastapi import APIRouter, Request, Query, Depends
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import decode_access_token
from config.sse_manager import sse_manager
from repositories.usuario import UsuarioRepository
from models.usuario import UsuarioDB

router = APIRouter(prefix="/sse", tags=["Server-Sent Events"])

DbSession = Annotated[Session, Depends(get_db)]


def _resolver_usuario_desde_token(token: Optional[str], db: Session):
    """
    🆕 EventSource (el cliente SSE del navegador) no permite mandar headers
    custom como Authorization, así que el token viaja como query param.
    Se decodifica igual que en AuthService.get_current_user, pero sin lanzar
    excepción: si el token falta o es inválido, simplemente se conecta como
    "anónimo" (no rompe el SSE, solo no aparecerá en "usuarios conectados").
    """
    if not token:
        return None
    payload = decode_access_token(token)
    if not payload or payload.get("type") != "access":
        return None
    email = payload.get("sub")
    if not email:
        return None
    repo = UsuarioRepository(UsuarioDB, db)
    user = repo.get_by_email(email)
    if not user or not user.activo:
        return None
    return {"id": user.id, "nombre": user.nombre, "email": user.email}


@router.get("/events")
async def sse_endpoint(
    request: Request,
    token: Optional[str] = Query(None),
    db: DbSession = None
):
    """
    Endpoint de Server-Sent Events
    Los clientes React se conectan aquí para recibir actualizaciones en tiempo real

    URL: GET /sse/events?token=<access_token>
    """
    usuario = _resolver_usuario_desde_token(token, db)
    return await sse_manager.connect(request, usuario)


@router.get("/health")
async def sse_health():
    """
    Verificar estado del servidor SSE y número de clientes conectados

    URL: GET /sse/health
    """
    return {
        "status": "ok",
        "service": "SSE Server",
        "connected_clients": sse_manager.get_connected_clients_count(),
        "timestamp": __import__('datetime').datetime.now().isoformat()
    }