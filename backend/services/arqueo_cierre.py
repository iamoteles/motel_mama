from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.arqueo_cierre import ArqueoCierreRepository
from schemas.arqueo_cierre import (
    ArqueoCierreCreate,
    ArqueoCierreUpdate,
    ArqueoCierreResponse,
    ArqueoCierreResumen
)
from models.arqueo_cierre import ArqueoCierroDB
from datetime import date, datetime
from typing import List, Optional
from config.sse_manager import sse_manager

class ArqueoCierreService:
    def __init__(self, db: Session):
        self.repository = ArqueoCierreRepository(ArqueoCierroDB, db)

    def get_all(self, skip: int = 0, limit: int = 100):
        """Obtiene todos los arqueos con paginación"""
        return self.repository.get_all(skip, limit)

    def get_by_id(self, arqueo_id: int):
        """Obtiene un arqueo por su ID"""
        arqueo = self.repository.get_by_id(arqueo_id)
        if not arqueo:
            raise HTTPException(status_code=404, detail="Arqueo no encontrado")
        return arqueo

    def get_by_fecha(self, fecha: date):
        """Obtiene arqueos de una fecha específica"""
        return self.repository.get_by_fecha(fecha)

    def get_by_rango_fecha(self, fecha_inicio: date, fecha_fin: date):
        """Obtiene arqueos en un rango de fechas"""
        if fecha_inicio and fecha_fin and fecha_inicio > fecha_fin:
            raise HTTPException(
                status_code=400,
                detail="La fecha de inicio debe ser menor o igual a la fecha fin"
            )
        return self.repository.get_by_rango_fecha(fecha_inicio, fecha_fin)
    
    def get_by_fecha_range(self, fecha_desde: Optional[date], fecha_hasta: Optional[date]):
        """
        Alias para get_by_rango_fecha (compatibilidad con exportaciones)
        """
        return self.get_by_rango_fecha(fecha_desde, fecha_hasta)

    def get_ultimo_cierre(self):
        """Obtiene el último arqueo registrado"""
        arqueo = self.repository.get_ultimo_cierre()
        if not arqueo:
            raise HTTPException(status_code=404, detail="No hay arqueos registrados")
        return arqueo

    def get_resumen_por_fecha(self, fecha: date):
        """Obtiene resumen de ventas y egresos por fecha"""
        resultado = self.repository.get_resumen_por_fecha(fecha)
        if not resultado or resultado.total_registros == 0:
            return ArqueoCierreResumen(
                total_ventas=0,
                total_egresos=0,
                saldo_final=0,
                total_registros=0
            )
        return ArqueoCierreResumen(
            total_ventas=resultado.total_ventas or 0,
            total_egresos=resultado.total_egresos or 0,
            saldo_final=(resultado.total_ventas or 0) - (resultado.total_egresos or 0),
            total_registros=resultado.total_registros or 0
        )
    
    def get_sumas_por_arqueo(self, arqueo: int):
        """Obtiene sumas de ventas por arqueo"""
        return self.repository.get_sumas_por_arqueo(arqueo)

    def create(self, arqueo: ArqueoCierreCreate):
        """Crea un nuevo arqueo"""
        return self.repository.create(arqueo.model_dump())

    def update(self, arqueo_id: int, arqueo: ArqueoCierreUpdate):
        """Actualiza un arqueo existente"""
        arqueo_actual = self.repository.get_by_id(arqueo_id)
        if not arqueo_actual:
            raise HTTPException(status_code=404, detail="Arqueo no encontrado")

        update_data = arqueo.model_dump(exclude_unset=True)
        return self.repository.update(arqueo_id, update_data)

    def delete(self, arqueo_id: int):
        """Elimina un arqueo"""
        if not self.repository.delete(arqueo_id):
            raise HTTPException(status_code=404, detail="Arqueo no encontrado")
        return True
    
    # ========================================
    # 🔥 NUEVA FUNCIÓN: Notificar cierre vía SSE
    # ========================================
    @staticmethod
    def notificar_cierre_sync(arqueo_anterior: int, arqueo_nuevo: int, usuario_id: int = None):
        """
        Notifica a todos los usuarios conectados que el arqueo fue cerrado.
        
        Esta función usa el SSE Manager existente para enviar notificaciones
        en tiempo real a todos los usuarios conectados.
        
        Args:
            arqueo_anterior: Número del arqueo que se cerró
            arqueo_nuevo: Número del nuevo arqueo activo
            usuario_id: ID del usuario que realizó el cierre (opcional)
            
        Returns:
            dict: {"success": bool, "usuarios_notificados": int}
            
        Ejemplo de uso en una ruta:
            service = ArqueoCierreService(db)
            service.notificar_cierre_sync(5, 6, usuario_id=1)
            
        O directamente:
            ArqueoCierreService.notificar_cierre_sync(5, 6)
        """
        try:
            evento_data = {
                "arqueo_anterior": arqueo_anterior,
                "arqueo_nuevo": arqueo_nuevo,
                "tipo": "CIERRE_ARQUEO",
                "mensaje": f"El arqueo {arqueo_anterior} ha sido cerrado. Nuevo arqueo: {arqueo_nuevo}",
                "timestamp": datetime.now().isoformat(),
                "usuario_id": usuario_id
            }
            
            # Usar broadcast_sync del SSE Manager (para funciones no-async)
            sse_manager.broadcast_sync("cierre_arqueo", evento_data)
            
            clientes = sse_manager.get_connected_clients_count()
            print(f"✅ Cierre de arqueo notificado (sync) a {clientes} usuarios")
            
            return {
                "success": True,
                "usuarios_notificados": clientes
            }
            
        except Exception as e:
            print(f"❌ Error al notificar cierre de arqueo: {str(e)}")
            return {
                "success": False,
                "error": str(e),
                "usuarios_notificados": 0
            }