# routes/sse.py
# Router para Server-Sent Events - Agregar a tu proyecto

from fastapi import APIRouter, Request
from config.sse_manager import sse_manager

router = APIRouter(prefix="/sse", tags=["Server-Sent Events"])

@router.get("/events")
async def sse_endpoint(request: Request):
    """
    Endpoint de Server-Sent Events
    Los clientes React se conectan aquí para recibir actualizaciones en tiempo real
    
    URL: GET /sse/events
    """
    return await sse_manager.connect(request)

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