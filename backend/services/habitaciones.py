from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.habitacion import HabitacionRepository
from repositories.estado_habitacion import EstadoHabitacionRepository
from repositories.habitacion_producto_temp import HabitacionProductoTempRepository
from repositories.tipo_habitacion import TipoHabitacionRepository
from models.habitacion import HabitacionDB
from models.tipo_habitacion import TipoHabitacionDB
from datetime import datetime
import json
import pytz

# 🆕 Importar SSE Manager
from config.sse_manager import sse_manager

# 🌍 ZONA HORARIA DE COLOMBIA (UTC-5)
COLOMBIA_TZ = pytz.timezone("America/Bogota")

def get_colombia_datetime():
    """
    Obtiene la fecha y hora actual de Colombia sin importar la configuración del sistema.
    Convierte UTC a hora de Colombia (UTC-5)
    """
    utc_now = datetime.now(pytz.UTC)
    colombia_now = utc_now.astimezone(COLOMBIA_TZ)
    return colombia_now

def get_colombia_time():
    """
    Obtiene solo la hora actual de Colombia (sin fecha)
    """
    colombia_now = get_colombia_datetime()
    return colombia_now.time()

class HabitacionesService:
    def __init__(self, db: Session):
        self.db = db
        self.habitacion_repo = HabitacionRepository(HabitacionDB, db)
        self.estado_repo = EstadoHabitacionRepository(db)
        self.producto_temp_repo = HabitacionProductoTempRepository(db)
        self.tipo_repo = TipoHabitacionRepository(TipoHabitacionDB, db)
    
    def get_all_estados(self):
        """Obtener todas las habitaciones con su estado actual"""
        habitaciones = self.habitacion_repo.get_all()
        result = []
        
        for hab in habitaciones:
            try:
                tipo = self.tipo_repo.get_by_id(hab.id_tipo_habitacion)
                if not tipo:
                    continue
                
                try:
                    if isinstance(tipo.precios, str):
                        precios = json.loads(tipo.precios)
                    elif isinstance(tipo.precios, dict):
                        precios = tipo.precios
                    else:
                        precios = {}
                except:
                    precios = {}
                
                estado = self.estado_repo.get_by_habitacion(hab.id)
                productos_temp = self.producto_temp_repo.get_by_habitacion(hab.id)
                
                entry_time_str = None
                time_str = None
                current_status = "available"
                current_amanecida_activa = 0
                current_amanecida_precio = None
                
                if estado:
                    current_status = estado.status
                    current_amanecida_activa = estado.amanecida_activa if estado.amanecida_activa else 0
                    current_amanecida_precio = float(estado.amanecida_precio) if estado.amanecida_precio else None
                    if estado.entry_time:
                        entry_time_str = estado.entry_time.strftime("%H:%M:%S")
                        time_str = entry_time_str
                
                products = []
                for p in productos_temp:
                    products.append({
                        "code": str(p.product_code),
                        "description": p.product_description or "",
                        "quantity": int(p.quantity),
                        "price": float(p.unit_price)
                    })
                
                habitacion_data = {
                    "id": int(hab.id),
                    "nombre": str(hab.nombre),
                    "tipo": {
                        "id": int(tipo.id),
                        "nombre": str(tipo.nombre),
                        "precios": precios
                    },
                    "status": current_status,
                    "entryTime": entry_time_str,
                    "time": time_str,
                    "amanecida_activa": current_amanecida_activa,
                    "amanecida_precio": current_amanecida_precio,
                    "products": products
                }
                
                result.append(habitacion_data)
                
            except Exception as e:
                print(f"Error procesando habitación {hab.id}: {str(e)}")
                continue
        
        return result
    
    def ocupar_habitacion(self, id_habitacion: int, id_usuario: int):
        """
        Marcar habitación como ocupada y guardar usuario que la activó
        """
        from models.estado_habitacion import EstadoHabitacionDB
        
        habitacion = self.habitacion_repo.get_by_id(id_habitacion)
        if not habitacion:
            raise HTTPException(status_code=404, detail="Habitación no encontrada")
        
        estado = self.estado_repo.get_by_habitacion(id_habitacion)
        
        # Obtener hora actual de Colombia
        colombia_time = get_colombia_time()
        colombia_datetime = get_colombia_datetime()
        
        if estado:
            estado.status = "occupied"
            estado.entry_time = colombia_time
            estado.exit_time = None
            estado.id_usuario_activo = id_usuario  # 🆕 GUARDAR USUARIO
            self.db.commit()
            self.db.refresh(estado)
        else:
            nuevo_estado = EstadoHabitacionDB(
                id_habitacion=id_habitacion,
                status="occupied",
                entry_time=colombia_time,
                id_usuario_activo=id_usuario  # 🆕 GUARDAR USUARIO
            )
            self.db.add(nuevo_estado)
            self.db.commit()
            self.db.refresh(nuevo_estado)
            estado = nuevo_estado
        
        # Notificar SSE
        sse_manager.broadcast_sync(
            event="room:occupied",
            data={
                "roomId": id_habitacion,
                "status": "occupied",
                "entryTime": estado.entry_time.strftime("%H:%M:%S"),
                "timestamp": colombia_datetime.isoformat()
            }
        )
        
        print(f"🔴 Habitación {id_habitacion} ocupada por usuario {id_usuario}")
        
        return {
            "id": id_habitacion,
            "status": "occupied",
            "entryTime": estado.entry_time.strftime("%H:%M:%S")
        }
    
    def actualizar_estado(self, id_habitacion: int, status: str):
        """
        🌍 Actualizar estado de habitación usando hora de Colombia
        y notificar vía SSE
        """
        habitacion = self.habitacion_repo.get_by_id(id_habitacion)
        if not habitacion:
            raise HTTPException(status_code=404, detail="Habitación no encontrada")
        
        estado = self.estado_repo.get_by_habitacion(id_habitacion)
        if not estado:
            raise HTTPException(status_code=404, detail="Estado no encontrado")
        
        estado.status = status
        colombia_datetime = get_colombia_datetime()
        
        if status == "available":
            estado.entry_time = None
            estado.exit_time = None
            self.producto_temp_repo.delete_by_habitacion(id_habitacion)
            
            # 🆕 Notificar liberación
            sse_manager.broadcast_sync(
                event="room:released",
                data={
                    "roomId": id_habitacion,
                    "status": "available",
                    "timestamp": colombia_datetime.isoformat()
                }
            )
            print(f"🟢 Habitación {id_habitacion} liberada - Notificación SSE enviada")
            
        elif status == "cleaning":
            # 🆕 Notificar limpieza
            sse_manager.broadcast_sync(
                event="room:cleaning",
                data={
                    "roomId": id_habitacion,
                    "status": "cleaning",
                    "timestamp": colombia_datetime.isoformat()
                }
            )
            print(f"🟡 Habitación {id_habitacion} en limpieza - Notificación SSE enviada")
        
        self.db.commit()
        self.db.refresh(estado)
        
        return {"id": id_habitacion, "status": status}
    
    def get_productos_temp(self, id_habitacion: int):
        """Obtener productos temporales"""
        productos = self.producto_temp_repo.get_by_habitacion(id_habitacion)
        
        result = []
        for p in productos:
            result.append({
                "code": str(p.product_code),
                "description": p.product_description or "",
                "quantity": int(p.quantity),
                "price": float(p.unit_price)
            })
        
        return result
    
    def guardar_productos_temp(self, id_habitacion: int, productos: list):
        """Guardar productos temporales"""
        habitacion = self.habitacion_repo.get_by_id(id_habitacion)
        if not habitacion:
            raise HTTPException(status_code=404, detail="Habitación no encontrada")
        
        self.producto_temp_repo.delete_by_habitacion(id_habitacion)
        
        for prod in productos:
            self.producto_temp_repo.upsert_producto(
                id_habitacion,
                str(prod["code"]),
                {
                    "product_description": prod.get("description", ""),
                    "quantity": int(prod["quantity"]),
                    "unit_price": float(prod["price"])
                }
            )
        
        self.db.commit()
        
        # 🆕 Notificar actualización de productos
        colombia_datetime = get_colombia_datetime()
        sse_manager.broadcast_sync(
            event="room:products-updated",
            data={
                "roomId": id_habitacion,
                "productCount": len(productos),
                "timestamp": colombia_datetime.isoformat()
            }
        )
        
        return {"message": "Productos guardados exitosamente"}
    
    #***********************************************
    #***************AMANECIDA************************
    #************************************************

    def guardarAmanecida(self, id_habitacion: int, precio: float):
        """Activar amanecida en la habitación y notificar vía SSE"""
        habitacion = self.habitacion_repo.get_by_id(id_habitacion)
        if not habitacion:
            raise HTTPException(status_code=404, detail="Habitación no encontrada")

        estado = self.estado_repo.get_by_habitacion(id_habitacion)
        if not estado:
            raise HTTPException(status_code=404, detail="Estado de habitación no encontrado")

        estado.amanecida_activa = 1
        estado.amanecida_precio = precio
        self.db.commit()
        self.db.refresh(estado)

        # 🆕 Notificar activación de amanecida
        colombia_datetime = get_colombia_datetime()
        sse_manager.broadcast_sync(
            event="room:amanecida-activated",
            data={
                "roomId": id_habitacion,
                "amanecida_activa": 1,
                "amanecida_precio": float(precio),
                "timestamp": colombia_datetime.isoformat()
            }
        )
        print(f"🌙 Amanecida activada en habitación {id_habitacion} - Notificación SSE enviada")

        return {"id": id_habitacion, "amanecida_activa": 1, "amanecida_precio": precio}

    def eliminarAmanecida(self, id_habitacion: int):
        """Desactivar amanecida en la habitación y notificar vía SSE"""
        habitacion = self.habitacion_repo.get_by_id(id_habitacion)
        if not habitacion:
            raise HTTPException(status_code=404, detail="Habitación no encontrada")

        estado = self.estado_repo.get_by_habitacion(id_habitacion)
        if not estado:
            raise HTTPException(status_code=404, detail="Estado de habitación no encontrado")

        estado.amanecida_activa = 0
        estado.amanecida_precio = None
        self.db.commit()
        self.db.refresh(estado)

        # 🆕 Notificar desactivación de amanecida
        colombia_datetime = get_colombia_datetime()
        sse_manager.broadcast_sync(
            event="room:amanecida-deactivated",
            data={
                "roomId": id_habitacion,
                "amanecida_activa": 0,
                "timestamp": colombia_datetime.isoformat()
            }
        )
        print(f"🌙 Amanecida desactivada en habitación {id_habitacion} - Notificación SSE enviada")

        return {"id": id_habitacion, "amanecida_activa": 0, "amanecida_precio": None}
    
    def obtenerAmanecida(self, id_habitacion: int):
        """Devuelve amanecida_activa y amanecida_precio de la habitación"""
        estado = self.estado_repo.get_by_habitacion(id_habitacion)
        if not estado:
            raise HTTPException(status_code=404, detail="Estado no encontrado")

        return {
            "amanecida_activa": getattr(estado, "amanecida_activa", 0),
            "amanecida_precio": getattr(estado, "amanecida_precio", None)
        }