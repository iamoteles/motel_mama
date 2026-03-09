from sqlalchemy.orm import Session
from datetime import datetime, date

class HabitacionHistorialRepository:
    def __init__(self, db: Session):
        self.db = db
        from models.habitacion_historial import HabitacionHistorialDB
        self.model = HabitacionHistorialDB
    
    def crear_registro(self, data: dict):
        """
        Crear registro de facturación o eliminación
        
        data = {
            'id_usuario_activo': int,     # Quien ocupó
            'id_usuario_accion': int,     # Quien facturó/eliminó
            'id_habitacion': int,
            'nombre_habitacion': str,
            'accion': 'facturacion' o 'eliminacion',
            'hora_ingreso': time,
            'hora_salida': time,
            'minutos_transcurridos': int,
            'id_venta': int (opcional),
            'monto_facturado': decimal (opcional),
            'arqueo': int
        }
        """
        nuevo = self.model(**data)
        self.db.add(nuevo)
        self.db.commit()
        self.db.refresh(nuevo)
        return nuevo
    
    def get_by_fecha_range(self, fecha_inicio: date, fecha_fin: date):
        """Obtener historial entre fechas"""
        return self.db.query(self.model).filter(
            self.model.fecha_creacion >= fecha_inicio,
            self.model.fecha_creacion < fecha_fin
        ).order_by(self.model.fecha_creacion.desc()).all()
    
    def get_by_usuario_activo(self, id_usuario: int, fecha_inicio: date = None, fecha_fin: date = None):
        """Obtener registros donde este usuario activó la habitación"""
        query = self.db.query(self.model).filter(
            self.model.id_usuario_activo == id_usuario
        )
        
        if fecha_inicio and fecha_fin:
            query = query.filter(
                self.model.fecha_creacion >= fecha_inicio,
                self.model.fecha_creacion < fecha_fin
            )
        
        return query.order_by(self.model.fecha_creacion.desc()).all()
    
    def get_by_usuario_accion(self, id_usuario: int, fecha_inicio: date = None, fecha_fin: date = None):
        """Obtener registros donde este usuario hizo la acción (facturó/eliminó)"""
        query = self.db.query(self.model).filter(
            self.model.id_usuario_accion == id_usuario
        )
        
        if fecha_inicio and fecha_fin:
            query = query.filter(
                self.model.fecha_creacion >= fecha_inicio,
                self.model.fecha_creacion < fecha_fin
            )
        
        return query.order_by(self.model.fecha_creacion.desc()).all()
    
    def get_by_habitacion(self, id_habitacion: int, fecha_inicio: date = None, fecha_fin: date = None):
        """Obtener historial de una habitación"""
        query = self.db.query(self.model).filter(
            self.model.id_habitacion == id_habitacion
        )
        
        if fecha_inicio and fecha_fin:
            query = query.filter(
                self.model.fecha_creacion >= fecha_inicio,
                self.model.fecha_creacion < fecha_fin
            )
        
        return query.order_by(self.model.fecha_creacion.desc()).all()
    
    def get_by_arqueo(self, arqueo: int):
        """Obtener historial de un arqueo"""
        return self.db.query(self.model).filter(
            self.model.arqueo == arqueo
        ).order_by(self.model.fecha_creacion.desc()).all()