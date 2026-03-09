from repositories.base import BaseRepository
from models.arqueo_cierre import ArqueoCierroDB
from models.venta import VentaDB
from sqlalchemy import func, and_
from datetime import datetime, date

class ArqueoCierreRepository(BaseRepository[ArqueoCierroDB]):
    def get_by_fecha(self, fecha: date):
        """Obtener arqueos de una fecha específica"""
        inicio = datetime.combine(fecha, datetime.min.time())
        fin = datetime.combine(fecha, datetime.max.time())
        return self.db.query(ArqueoCierroDB).filter(
            and_(
                ArqueoCierroDB.fecha_creacion >= inicio,
                ArqueoCierroDB.fecha_creacion <= fin
            )
        ).all()
    
    def get_by_rango_fecha(self, fecha_inicio: date, fecha_fin: date):
        """Obtener arqueos en un rango de fechas"""
        inicio = datetime.combine(fecha_inicio, datetime.min.time())
        fin = datetime.combine(fecha_fin, datetime.max.time())
        return self.db.query(ArqueoCierroDB).filter(
            and_(
                ArqueoCierroDB.fecha_creacion >= inicio,
                ArqueoCierroDB.fecha_creacion <= fin
            )
        ).order_by(ArqueoCierroDB.fecha_creacion.desc()).all()
    
    def get_ultimo_cierre(self):
        """Obtener el último arqueo registrado"""
        return self.db.query(ArqueoCierroDB).order_by(
            ArqueoCierroDB.fecha_creacion.desc()
        ).first()
    
    def get_resumen_por_fecha(self, fecha: date):
        """Obtener resumen de arqueos por fecha"""
        inicio = datetime.combine(fecha, datetime.min.time())
        fin = datetime.combine(fecha, datetime.max.time())
        
        resultado = self.db.query(
            func.sum(ArqueoCierroDB.venta_total).label('total_ventas'),
            func.sum(ArqueoCierroDB.egreso_total).label('total_egresos'),
            func.count(ArqueoCierroDB.id).label('total_registros')
        ).filter(
            and_(
                ArqueoCierroDB.fecha_creacion >= inicio,
                ArqueoCierroDB.fecha_creacion <= fin
            )
        ).first()
        
        return resultado
    
    def get_sumas_por_arqueo(self, arqueo_id: int):
        """Obtener la suma de efectivo, nequi y datafono de las ventas asociadas a un arqueo"""
        resultado = self.db.query(
            func.coalesce(func.sum(VentaDB.efectivo), 0).label('total_efectivo'),
            func.coalesce(func.sum(VentaDB.nequi), 0).label('total_nequi'),
            func.coalesce(func.sum(VentaDB.datafono), 0).label('total_datafono')
        ).filter(VentaDB.arqueo == arqueo_id).first()

        return {
            "total_efectivo": resultado.total_efectivo,
            "total_nequi": resultado.total_nequi,
            "total_datafono": resultado.total_datafono
        }
    
    def get_by_arqueo_numero(self, arqueo: int):
        return self.db.query(ArqueoCierroDB).filter(ArqueoCierroDB.arqueo == arqueo).first()