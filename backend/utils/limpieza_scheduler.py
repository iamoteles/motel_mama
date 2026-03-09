# utils/limpieza_scheduler.py
# Sistema mejorado para pasar habitaciones de limpieza a disponible

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from datetime import datetime, timedelta
import pytz
from sqlalchemy.orm import Session
from config.database import SessionLocal
from config.sse_manager import sse_manager

class LimpiezaScheduler:
    """
    Scheduler para gestión automática de habitaciones en limpieza
    """
    
    def __init__(self):
        self.scheduler = BackgroundScheduler()
        self.scheduler.start()
        print("✅ Scheduler de limpieza iniciado")
    
    def programar_limpieza_habitacion(self, habitacion_id: int, tiempo_limpieza_minutos: int = 5):
        """
        Programar la liberación automática de una habitación específica
        
        Args:
            habitacion_id: ID de la habitación
            tiempo_limpieza_minutos: Tiempo en minutos para la limpieza (default: 5)
        """
        bogota_tz = pytz.timezone("America/Bogota")
        tiempo_ejecucion = datetime.now(bogota_tz) + timedelta(minutes=tiempo_limpieza_minutos)
        
        # Crear un job único para esta habitación
        job_id = f"limpieza_habitacion_{habitacion_id}"
        
        # Eliminar job anterior si existe
        if self.scheduler.get_job(job_id):
            self.scheduler.remove_job(job_id)
        
        # Programar nuevo job
        self.scheduler.add_job(
            func=self._liberar_habitacion,
            trigger='date',
            run_date=tiempo_ejecucion,
            args=[habitacion_id],
            id=job_id,
            replace_existing=True
        )
        
        print(f"🟡 Habitación {habitacion_id} programada para limpieza por {tiempo_limpieza_minutos} min")
        print(f"⏰ Se liberará automáticamente a las {tiempo_ejecucion.strftime('%H:%M:%S')}")
    
    def _liberar_habitacion(self, habitacion_id: int):
        """
        Liberar una habitación de limpieza a disponible
        (Función interna llamada por el scheduler)
        """
        db = SessionLocal()
        try:
            from repositories.estado_habitacion import EstadoHabitacionRepository
            from repositories.habitacion import HabitacionRepository
            from models.habitacion import HabitacionDB
            
            estado_repo = EstadoHabitacionRepository(db)
            habitacion_repo = HabitacionRepository(HabitacionDB, db)
            
            # Obtener estado actual
            estado = estado_repo.get_by_habitacion(habitacion_id)
            
            if not estado:
                print(f"⚠️ Habitación {habitacion_id} no tiene estado registrado")
                return
            
            # Solo liberar si está en limpieza
            if estado.status == "cleaning":
                # Actualizar a disponible
                estado.status = "available"
                estado.entry_time = None
                estado.exit_time = None
                estado.amanecida_activa = 0
                estado.amanecida_precio = None
                
                db.commit()
                db.refresh(estado)
                
                # Obtener nombre de habitación
                habitacion = habitacion_repo.get_by_id(habitacion_id)
                nombre_habitacion = habitacion.nombre if habitacion else str(habitacion_id)
                
                # 🆕 NOTIFICAR VÍA SSE
                sse_manager.broadcast_sync(
                    event="room:released",
                    data={
                        "roomId": habitacion_id,
                        "status": "available",
                        "timestamp": datetime.now().isoformat(),
                        "releasedBy": "scheduler_automatico"
                    }
                )
                
                print(f"✅ Habitación {nombre_habitacion} liberada automáticamente de limpieza")
                print(f"📡 SSE: Notificación enviada a todos los clientes")
            else:
                print(f"ℹ️ Habitación {habitacion_id} ya no está en limpieza (estado: {estado.status})")
                
        except Exception as e:
            print(f"❌ Error al liberar habitación {habitacion_id}: {e}")
            db.rollback()
        finally:
            db.close()
    
    def liberar_todas_limpiezas(self):
        """
        Liberar manualmente todas las habitaciones en limpieza
        (Para el botón "Liberar Limpiezas")
        """
        db = SessionLocal()
        try:
            from repositories.estado_habitacion import EstadoHabitacionRepository
            from repositories.habitacion import HabitacionRepository
            from models.habitacion import HabitacionDB
            
            estado_repo = EstadoHabitacionRepository(db)
            habitacion_repo = HabitacionRepository(HabitacionDB, db)
            
            # Obtener todas las habitaciones en limpieza
            from models.estado_habitacion import EstadoHabitacionDB
            habitaciones_limpieza = db.query(EstadoHabitacionDB).filter(
                EstadoHabitacionDB.status == "cleaning"
            ).all()
            
            if not habitaciones_limpieza:
                print("ℹ️ No hay habitaciones en limpieza")
                return {
                    "success": True,
                    "message": "No hay habitaciones en limpieza",
                    "liberadas": 0
                }
            
            liberadas = 0
            for estado in habitaciones_limpieza:
                try:
                    # Actualizar a disponible
                    estado.status = "available"
                    estado.entry_time = None
                    estado.exit_time = None
                    estado.amanecida_activa = 0
                    estado.amanecida_precio = None
                    
                    db.commit()
                    
                    # Notificar vía SSE
                    sse_manager.broadcast_sync(
                        event="room:released",
                        data={
                            "roomId": estado.id_habitacion,
                            "status": "available",
                            "timestamp": datetime.now().isoformat(),
                            "releasedBy": "boton_liberar_limpiezas"
                        }
                    )
                    
                    liberadas += 1
                    
                    # Cancelar job programado si existe
                    job_id = f"limpieza_habitacion_{estado.id_habitacion}"
                    if self.scheduler.get_job(job_id):
                        self.scheduler.remove_job(job_id)
                    
                except Exception as e:
                    print(f"❌ Error liberando habitación {estado.id_habitacion}: {e}")
                    continue
            
            print(f"✅ {liberadas} habitaciones liberadas manualmente")
            
            return {
                "success": True,
                "message": f"{liberadas} habitaciones liberadas",
                "liberadas": liberadas
            }
            
        except Exception as e:
            print(f"❌ Error al liberar habitaciones: {e}")
            db.rollback()
            return {
                "success": False,
                "error": str(e),
                "liberadas": 0
            }
        finally:
            db.close()
    
    def shutdown(self):
        """Detener el scheduler"""
        self.scheduler.shutdown()
        print("🛑 Scheduler de limpieza detenido")

# Instancia global del scheduler
limpieza_scheduler = LimpiezaScheduler()