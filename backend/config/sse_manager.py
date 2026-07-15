# config/sse_manager.py
# Gestor de Server-Sent Events integrado con tu arquitectura FastAPI existente

import asyncio
import json
from datetime import datetime
from typing import List, Dict, Any, Optional
from fastapi import Request
from sse_starlette.sse import EventSourceResponse

class SSEManager:
    """
    Gestor centralizado de conexiones SSE
    Integrado con tu sistema de habitaciones existente
    """

    def __init__(self):
        # 🆕 cada cliente es ahora {"queue", "usuario", "conectado_desde"} en vez de solo Queue,
        # para poder saber qué usuario está detrás de cada conexión.
        self.clients: List[Dict[str, Any]] = []

    async def connect(self, request: Request, usuario: Optional[dict] = None) -> EventSourceResponse:
        """
        Conectar un nuevo cliente SSE.
        `usuario` (opcional): {"id", "nombre", "email"} si la conexión trae un token válido.
        """
        queue = asyncio.Queue()
        client = {
            "queue": queue,
            "usuario": usuario,
            "conectado_desde": datetime.now().isoformat()
        }
        self.clients.append(client)

        async def event_generator():
            client_id = id(queue)
            try:
                welcome_data = {
                    "clientId": client_id,
                    "timestamp": datetime.now().isoformat(),
                    "message": "Conectado al servidor SSE - Motel Mama"
                }
                yield {
                    "event": "connected",
                    "data": json.dumps(welcome_data)
                }

                quien = usuario["email"] if usuario else "anónimo"
                print(f"✅ Cliente SSE conectado: {client_id} (usuario: {quien}) (Total: {len(self.clients)})")

                # 🆕 avisar a todos que este usuario tiene una conexión activa
                if usuario:
                    await self.broadcast("usuario:conectado", {
                        "usuario_id": usuario["id"],
                        "nombre": usuario["nombre"],
                        "email": usuario["email"],
                        "timestamp": datetime.now().isoformat()
                    })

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
                self.clients = [c for c in self.clients if c["queue"] is not queue]
                print(f"📊 Clientes SSE restantes: {len(self.clients)}")

                # 🆕 avisar desconexión solo si este usuario ya no tiene NINGUNA otra
                # conexión activa (pudo tener el celular Y la laptop abiertos a la vez)
                if usuario and not any(
                    c["usuario"] and c["usuario"]["id"] == usuario["id"] for c in self.clients
                ):
                    self.broadcast_sync("usuario:desconectado", {
                        "usuario_id": usuario["id"],
                        "nombre": usuario["nombre"],
                        "email": usuario["email"],
                        "timestamp": datetime.now().isoformat()
                    })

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
        for client in self.clients:
            try:
                await client["queue"].put(message)
            except Exception as e:
                print(f"❌ Error enviando a cliente: {e}")
                dead_clients.append(client)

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

        for client in self.clients[:]:
            try:
                client["queue"].put_nowait(message)
            except Exception as e:
                pass  # Ignorar errores en broadcast sync

    def get_connected_clients_count(self) -> int:
        """Obtener número de conexiones activas (una persona puede tener varias: celular + PC)"""
        return len(self.clients)

    def get_connected_users(self) -> List[Dict[str, Any]]:
        """🆕 Lista de usuarios ÚNICOS conectados (identificados por token), con cuántas
        conexiones tiene cada uno (ej: 2 si tiene el celular y la laptop abiertos)."""
        usuarios: Dict[int, Dict[str, Any]] = {}
        for client in self.clients:
            u = client["usuario"]
            if not u:
                continue
            if u["id"] not in usuarios:
                usuarios[u["id"]] = {
                    "id": u["id"],
                    "nombre": u["nombre"],
                    "email": u["email"],
                    "conexiones": 0,
                    "conectado_desde": client["conectado_desde"]
                }
            usuarios[u["id"]]["conexiones"] += 1
        return list(usuarios.values())

# Instancia global
sse_manager = SSEManager()