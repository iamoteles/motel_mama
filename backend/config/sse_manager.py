# config/sse_manager.py
# Gestor de Server-Sent Events integrado con tu arquitectura FastAPI existente

import asyncio
import json
from datetime import datetime
from typing import List, Dict, Any
from fastapi import Request
from sse_starlette.sse import EventSourceResponse

class SSEManager:
    """
    Gestor centralizado de conexiones SSE
    Integrado con tu sistema de habitaciones existente
    """
    
    def __init__(self):
        self.clients: List[asyncio.Queue] = []
        
    async def connect(self, request: Request) -> EventSourceResponse:
        """Conectar un nuevo cliente SSE"""
        queue = asyncio.Queue()
        self.clients.append(queue)
        
        async def event_generator():
            try:
                client_id = id(queue)
                welcome_data = {
                    "clientId": client_id,
                    "timestamp": datetime.now().isoformat(),
                    "message": "Conectado al servidor SSE - Motel Mama"
                }
                yield {
                    "event": "connected",
                    "data": json.dumps(welcome_data)
                }
                
                print(f"✅ Cliente SSE conectado: {client_id} (Total: {len(self.clients)})")
                
                while True:
                    if await request.is_disconnected():
                        print(f"❌ Cliente SSE desconectado: {client_id}")
                        break
                    
                    try:
                        event = await asyncio.wait_for(queue.get(), timeout=30.0)
                        yield event
                    except asyncio.TimeoutError:
                        yield {
                            "event": "ping",
                            "data": json.dumps({"timestamp": datetime.now().isoformat()})
                        }
                        
            except asyncio.CancelledError:
                print(f"❌ Conexión SSE cancelada: {client_id}")
            finally:
                if queue in self.clients:
                    self.clients.remove(queue)
                print(f"📊 Clientes SSE restantes: {len(self.clients)}")
        
        return EventSourceResponse(event_generator())
    
    async def broadcast(self, event: str, data: Dict[str, Any]):
        """Enviar evento a TODOS los clientes conectados (async)"""
        if not self.clients:
            print(f"⚠️ No hay clientes SSE para broadcast: {event}")
            return
        
        message = {
            "event": event,
            "data": json.dumps(data, default=str)  # default=str para datetime
        }
        
        print(f"📡 SSE Broadcasting '{event}' a {len(self.clients)} clientes")
        
        dead_clients = []
        for client_queue in self.clients:
            try:
                await client_queue.put(message)
            except Exception as e:
                print(f"❌ Error enviando a cliente: {e}")
                dead_clients.append(client_queue)
        
        for dead_client in dead_clients:
            if dead_client in self.clients:
                self.clients.remove(dead_client)
    
    def broadcast_sync(self, event: str, data: Dict[str, Any]):
        """
        Versión sincrónica para usar en funciones normales (no async)
        IMPORTANTE: Usa esto en tus servicios actuales
        """
        if not self.clients:
            return
        
        message = {
            "event": event,
            "data": json.dumps(data, default=str)
        }
        
        print(f"📡 SSE Broadcasting sync '{event}' a {len(self.clients)} clientes")
        
        for client_queue in self.clients[:]:
            try:
                client_queue.put_nowait(message)
            except Exception as e:
                pass  # Ignorar errores en broadcast sync
    
    def get_connected_clients_count(self) -> int:
        """Obtener número de clientes conectados"""
        return len(self.clients)

# Instancia global
sse_manager = SSEManager()