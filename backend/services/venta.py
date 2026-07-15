from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.venta import VentaRepository
from repositories.estado_habitacion import EstadoHabitacionRepository
from repositories.habitacion_producto_temp import HabitacionProductoTempRepository
from repositories.producto import ProductoRepository
from repositories.arqueo import ArqueoRepository
from models.venta import VentaDB
from models.venta_producto import VentaProductoDB
from models.producto import ProductoDB
from datetime import datetime
from utils.limpieza_scheduler import limpieza_scheduler
# 🆕 Importar SSE Manager
from config.sse_manager import sse_manager
from utils.configuracion_helper import get_tiempo_limpieza

import random

class VentaService:
    def __init__(self, db: Session):
        self.db = db
        self.venta_repo = VentaRepository(db)
        self.estado_repo = EstadoHabitacionRepository(db)
        self.producto_temp_repo = HabitacionProductoTempRepository(db)
        self.producto_repo = ProductoRepository(ProductoDB, db)
        self.arqueo_repo = ArqueoRepository(db)

    def _get_arqueo_actual(self) -> int:
        arqueo_actual = self.arqueo_repo.get_current()
        if not arqueo_actual or not arqueo_actual.numero:
            raise HTTPException(
                status_code=400,
                detail="No hay un arqueo activo configurado"
            )
        return int(arqueo_actual.numero)
    
    def facturar(self, data: dict):
        """Generar factura y guardar venta"""
        try:
            id_habitacion = data["id_habitacion"]
            entry_time = data["entryTime"]
            exit_time = data["exitTime"]
            duration = data["duration"]
            hourly_rate = data["hourlyRate"]
            efectivo = data["efectivo"]
            nequi = data["nequi"]
            datafono = data["datafono"]
            amanecida_activa = data["amanecida_activa"]
            reserva = data.get("reserva", None)
            arqueo = self._get_arqueo_actual()
            products = data.get("products", [])
            id_usuario_accion = data.get("id_usuario")
            
            if isinstance(entry_time, str):
                entry_time = datetime.strptime(entry_time, "%H:%M:%S").time()
            if isinstance(exit_time, str):
                exit_time = datetime.strptime(exit_time, "%H:%M:%S").time()
            
            products_total = sum(float(p["price"]) * int(p["quantity"]) for p in products)
            total = products_total + float(hourly_rate)
            
            invoice_number = random.randint(10000, 99999)
            contador = 0
            while self.venta_repo.get_by_invoice(invoice_number) and contador < 100:
                invoice_number = random.randint(10000, 99999)
                contador += 1
            
            nueva_venta = VentaDB(
                id_habitacion=id_habitacion,
                invoice_number=invoice_number,
                entry_time=entry_time,
                exit_time=exit_time,
                duration_minutes=duration,
                hourly_rate=hourly_rate,
                products_total=products_total,
                total=total,
                efectivo=efectivo,
                nequi=nequi,
                datafono=datafono,
                amanecida_activa=amanecida_activa,
                reserva=reserva,
                arqueo=arqueo
            )
            self.db.add(nueva_venta)
            self.db.flush()
            
            # Insertar productos y descontar
            for prod in products:
                producto_venta = VentaProductoDB(
                    id_venta=nueva_venta.id,
                    product_code=str(prod["code"]),
                    product_description=prod.get("description"),
                    quantity=int(prod["quantity"]),
                    unit_price=float(prod["price"]),
                    subtotal=float(prod["price"]) * int(prod["quantity"])
                )
                self.db.add(producto_venta)
                
                # Buscar producto por ID o nombre
                producto = self.producto_repo.get_by_id(int(prod["code"]))
                if producto:
                    if producto.cantidad < int(prod["quantity"]):
                        self.db.rollback()
                        raise HTTPException(
                            status_code=400,
                            detail=f"Cantidad insuficiente. Disponible: {producto.cantidad}"
                        )
                    producto.cantidad = producto.cantidad - int(prod["quantity"])
            
            estado = self.estado_repo.get_by_habitacion(id_habitacion)

            id_usuario_activo = None

            if estado:
                id_usuario_activo = estado.id_usuario_activo

                estado.status = "cleaning"
                estado.exit_time = exit_time

                # 🆕 PROGRAMAR LIBERACIÓN AUTOMÁTICA (CORREGIDO)
                tiempo_limpieza = get_tiempo_limpieza(1)  # 5 minutos por defecto
                
                limpieza_scheduler.programar_limpieza_habitacion(
                    habitacion_id=id_habitacion,  # ✅ CORREGIDO: usar id_habitacion
                    tiempo_limpieza_minutos=tiempo_limpieza
                )
                
                print(f"⏰ Habitación {id_habitacion} programada para liberarse en {tiempo_limpieza} min")
            
            self.producto_temp_repo.delete_by_habitacion(id_habitacion)
            
            self.db.commit()
            self.db.refresh(nueva_venta)

            # GUARDAR EN HISTORIAL
            if id_usuario_activo and id_usuario_accion:
                try:
                    from repositories.habitacion_historial import HabitacionHistorialRepository
                    from repositories.habitacion import HabitacionRepository
                    from models.habitacion import HabitacionDB
                    
                    historial_repo = HabitacionHistorialRepository(self.db)
                    hab_repo = HabitacionRepository(HabitacionDB, self.db)
                    
                    habitacion = hab_repo.get_by_id(id_habitacion)
                    
                    historial_repo.crear_registro({
                        'id_usuario_activo': id_usuario_activo,
                        'id_usuario_accion': id_usuario_accion,
                        'id_habitacion': id_habitacion,
                        'nombre_habitacion': habitacion.nombre if habitacion else str(id_habitacion),
                        'accion': 'facturacion',
                        'hora_ingreso': entry_time,
                        'hora_salida': exit_time,
                        'minutos_transcurridos': duration,
                        'id_venta': nueva_venta.id,
                        'monto_facturado': total,
                        'arqueo': arqueo
                    })
                    
                    print(f"📝 Historial: Facturación guardada - Activó: {id_usuario_activo}, Facturó: {id_usuario_accion}")
                    
                except Exception as e:
                    print(f"⚠️ Error guardando historial (no crítico): {e}")
                    import traceback
                    traceback.print_exc()
            else:
                print(f"⚠️ No se guardó historial - id_usuario_activo: {id_usuario_activo}, id_usuario_accion: {id_usuario_accion}")
            
            # 🆕 NOTIFICAR NUEVA VENTA VÍA SSE
            from repositories.habitacion import HabitacionRepository
            from models.habitacion import HabitacionDB
            habitacion_repo = HabitacionRepository(HabitacionDB, self.db)
            habitacion = habitacion_repo.get_by_id(id_habitacion)
            nombre_habitacion = habitacion.nombre if habitacion else str(id_habitacion)
            
            sse_manager.broadcast_sync(
                event="sale:created",
                data={
                    "venta": {
                        "id": nueva_venta.id,
                        "habitacion": nombre_habitacion,
                        "habitacion_id": id_habitacion,
                        "exitTime": exit_time.strftime("%H:%M:%S"),
                        "entryTime": entry_time.strftime("%H:%M:%S"),
                        "duration": duration,
                        "total": float(total),
                        "efectivo": float(efectivo),
                        "nequi": float(nequi),
                        "datafono": float(datafono),
                        "amanecida_activa": amanecida_activa,
                        "reserva": reserva,
                        "hourlyRate": float(hourly_rate),
                        "invoice": invoice_number,
                    },
                    "timestamp": datetime.now().isoformat()
                }
            )
            
            # 🆕 NOTIFICAR HABITACIÓN EN LIMPIEZA
            sse_manager.broadcast_sync(
                event="room:cleaning",
                data={
                    "roomId": id_habitacion,
                    "status": "cleaning",
                    "timestamp": datetime.now().isoformat()
                }
            )
            
            print(f"💰 Venta {nueva_venta.id} registrada - Habitación {nombre_habitacion} en limpieza")
            print(f"📡 SSE: Notificación enviada a todos los clientes")
            
            return {
                "invoiceNumber": invoice_number,
                "total": float(total),
                "id_venta": nueva_venta.id
            }
            
        except HTTPException:
            raise
        except Exception as e:
            self.db.rollback()
            print(f"Error al facturar: {str(e)}")
            import traceback
            traceback.print_exc()
            raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
    
    def get_ventas(self, fecha_inicio: datetime = None, fecha_fin: datetime = None):
        """Obtener historial de ventas"""
        if fecha_inicio and fecha_fin:
            ventas = self.venta_repo.get_by_date_range(fecha_inicio, fecha_fin)
        else:
            ventas = self.venta_repo.get_all()
        
        return [
            {
                "id": v.id,
                "habitacion": str(v.id_habitacion),
                "invoice": v.invoice_number,
                "entryTime": v.entry_time.strftime("%H:%M:%S"),
                "exitTime": v.exit_time.strftime("%H:%M:%S"),
                "duration": v.duration_minutes,
                "total": float(v.total),
                "created_at": v.created_at.isoformat()
            }
            for v in ventas
        ]
    
    def get_venta_detalle(self, id_venta: int):
        """Obtener detalle de venta"""
        venta = self.venta_repo.get_by_id(id_venta)
        if not venta:
            raise HTTPException(status_code=404, detail="Venta no encontrada")
        
        return {
            "venta": {
                "id": venta.id,
                "habitacion": str(venta.id_habitacion),
                "invoice": venta.invoice_number,
                "total": float(venta.total),
                "entryTime": venta.entry_time.strftime("%H:%M:%S"),
                "exitTime": venta.exit_time.strftime("%H:%M:%S"),
                "duration": venta.duration_minutes,
                "hourlyRate": float(venta.hourly_rate)
            },
            "productos": [
                {
                    "description": p.product_description,
                    "quantity": p.quantity,
                    "price": float(p.unit_price),
                    "subtotal": float(p.subtotal)
                }
                for p in venta.productos
            ]
        }
    
    def get_ventas_by_arqueo(self, arqueo: int):
        """Obtener ventas por número de arqueo, ordenadas por ID"""
        ventas = self.venta_repo.get_by_arqueo(arqueo)
        
        return [
            {
                "id": v.id,
                "habitacion": str(v.id_habitacion),
                "invoice": v.invoice_number,
                "entryTime": v.entry_time.strftime("%H:%M:%S"),
                "exitTime": v.exit_time.strftime("%H:%M:%S"),
                "duration": v.duration_minutes,
                "hourlyRate": float(v.hourly_rate),
                "productsTotal": float(v.products_total),
                "total": float(v.total),
                "efectivo": float(v.efectivo) if v.efectivo else 0,
                "nequi": float(v.nequi) if v.nequi else 0,
                "datafono": float(v.datafono) if v.datafono else 0,
                "amanecida_activa": v.amanecida_activa,
                "arqueo": v.arqueo,
                "created_at": v.created_at.isoformat()
            }
            for v in ventas
        ]
