from fastapi import HTTPException
from sqlalchemy.orm import Session
from datetime import date, time as dt_time
from typing import Optional, List

from repositories.habitacion_historial import HabitacionHistorialRepository
from schemas.habitacion_historial import (
    HabitacionHistorialCreate,
    FacturacionCreate,
    EliminacionCreate,
    HistorialFiltros,
    HabitacionHistorialResponse
)
from models.habitacion_historial import HabitacionHistorialDB, AccionEnum


class HabitacionHistorialService:
    def __init__(self, db: Session):
        self.db = db
        self.repository = HabitacionHistorialRepository(db)
    
    # ============ CREAR REGISTROS ============
    
    def crear_facturacion(self, data: FacturacionCreate) -> HabitacionHistorialDB:
        """Crear registro de facturación en el historial"""
        try:
            # Convertir strings a time
            hora_ingreso = dt_time.fromisoformat(data.hora_ingreso)
            hora_salida = dt_time.fromisoformat(data.hora_salida)
            
            registro_data = {
                'id_usuario_activo': data.id_usuario_activo,
                'id_usuario_accion': data.id_usuario_accion,
                'id_habitacion': data.id_habitacion,
                'nombre_habitacion': data.nombre_habitacion,
                'accion': AccionEnum.facturacion,
                'hora_ingreso': hora_ingreso,
                'hora_salida': hora_salida,
                'minutos_transcurridos': data.minutos_transcurridos,
                'id_venta': data.id_venta,
                'monto_facturado': data.monto_facturado,
                'arqueo': data.arqueo
            }
            
            registro = self.repository.crear_registro(registro_data)
            self.db.commit()
            
            print(f"✅ Historial: Facturación guardada - Venta #{data.id_venta}, Habitación {data.nombre_habitacion}")
            return registro
            
        except Exception as e:
            self.db.rollback()
            print(f"❌ Error guardando facturación en historial: {e}")
            raise HTTPException(status_code=500, detail=f"Error al guardar facturación: {str(e)}")
    
    def crear_eliminacion(self, data: EliminacionCreate) -> HabitacionHistorialDB:
        """Crear registro de eliminación en el historial"""
        try:
            # Convertir strings a time
            hora_ingreso = dt_time.fromisoformat(data.hora_ingreso)
            hora_salida = dt_time.fromisoformat(data.hora_salida)
            
            registro_data = {
                'id_usuario_activo': data.id_usuario_activo,
                'id_usuario_accion': data.id_usuario_accion,
                'id_habitacion': data.id_habitacion,
                'nombre_habitacion': data.nombre_habitacion,
                'accion': AccionEnum.eliminacion,
                'hora_ingreso': hora_ingreso,
                'hora_salida': hora_salida,
                'minutos_transcurridos': data.minutos_transcurridos,
                'id_venta': None,
                'monto_facturado': None,
                'arqueo': data.arqueo
            }
            
            registro = self.repository.crear_registro(registro_data)
            self.db.commit()
            
            print(f"✅ Historial: Eliminación guardada - Activó: {data.id_usuario_activo}, Eliminó: {data.id_usuario_accion}")
            return registro
            
        except Exception as e:
            self.db.rollback()
            print(f"❌ Error guardando eliminación en historial: {e}")
            raise HTTPException(status_code=500, detail=f"Error al guardar eliminación: {str(e)}")
    
    # ============ CONSULTAS ============
    
    def get_historial(self, filtros: HistorialFiltros) -> dict:
        """Obtener historial con filtros aplicados"""
        from datetime import timedelta
        
        # Determinar rango de fechas
        if not filtros.fecha_inicio or not filtros.fecha_fin:
            fecha_fin = date.today() + timedelta(days=1)
            fecha_inicio = fecha_fin - timedelta(days=30)
        else:
            fecha_inicio = filtros.fecha_inicio
            fecha_fin = filtros.fecha_fin + timedelta(days=1)  # Incluir todo el día
        
        # Aplicar filtros específicos
        if filtros.id_usuario_activo:
            registros = self.repository.get_by_usuario_activo(
                filtros.id_usuario_activo, fecha_inicio, fecha_fin
            )
        elif filtros.id_usuario_accion:
            registros = self.repository.get_by_usuario_accion(
                filtros.id_usuario_accion, fecha_inicio, fecha_fin
            )
        elif filtros.id_habitacion:
            registros = self.repository.get_by_habitacion(
                filtros.id_habitacion, fecha_inicio, fecha_fin
            )
        elif filtros.arqueo:
            registros = self.repository.get_by_arqueo(filtros.arqueo)
        else:
            registros = self.repository.get_by_fecha_range(fecha_inicio, fecha_fin)
        
        # Filtrar por acción si se especifica
        if filtros.accion:
            registros = [r for r in registros if r.accion == filtros.accion]
        
        return {
            "success": True,
            "total": len(registros),
            "data": [self._formatear_registro(r) for r in registros]
        }
    
    def get_by_id(self, historial_id: int) -> Optional[HabitacionHistorialResponse]:
        """Obtener un registro específico por ID"""
        registro = self.db.query(HabitacionHistorialDB).filter(
            HabitacionHistorialDB.id == historial_id
        ).first()
        
        if not registro:
            raise HTTPException(status_code=404, detail="Registro de historial no encontrado")
        
        return self._formatear_registro(registro)
    
    def get_by_arqueo(self, arqueo: int) -> dict:
        """Obtener historial de un arqueo específico"""
        registros = self.repository.get_by_arqueo(arqueo)
        
        return {
            "success": True,
            "total": len(registros),
            "data": [self._formatear_registro(r) for r in registros]
        }
    
    def get_by_habitacion(self, id_habitacion: int, fecha_inicio: date = None, fecha_fin: date = None) -> dict:
        """Obtener historial de una habitación específica"""
        registros = self.repository.get_by_habitacion(id_habitacion, fecha_inicio, fecha_fin)
        
        return {
            "success": True,
            "total": len(registros),
            "data": [self._formatear_registro(r) for r in registros]
        }
    
    # ============ HELPERS ============
    
    def _formatear_registro(self, registro: HabitacionHistorialDB) -> dict:
        """Formatear un registro para la respuesta JSON"""
        return {
            "id": registro.id,
            "id_usuario_activo": registro.id_usuario_activo,
            "id_usuario_accion": registro.id_usuario_accion,
            "id_habitacion": registro.id_habitacion,
            "nombre_habitacion": registro.nombre_habitacion,
            "accion": registro.accion.value if hasattr(registro.accion, 'value') else registro.accion,
            "hora_ingreso": registro.hora_ingreso.strftime("%H:%M:%S") if registro.hora_ingreso else None,
            "hora_salida": registro.hora_salida.strftime("%H:%M:%S") if registro.hora_salida else None,
            "minutos_transcurridos": registro.minutos_transcurridos,
            "id_venta": registro.id_venta,
            "monto_facturado": float(registro.monto_facturado) if registro.monto_facturado else None,
            "arqueo": registro.arqueo,
            "fecha_creacion": registro.fecha_creacion.isoformat() if registro.fecha_creacion else None
        }