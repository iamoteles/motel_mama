from repositories.base import BaseRepository
from models.tipo_gasto import TipoGastoDB

class TipoGastoRepository(BaseRepository[TipoGastoDB]):
    def get_activos(self):
        """Obtener solo tipos de gasto activos"""
        return self.db.query(TipoGastoDB).filter(TipoGastoDB.activo == 1).all()
    
    def get_by_nombre(self, nombre: str):
        """Buscar tipo de gasto por nombre exacto"""
        return self.db.query(TipoGastoDB).filter(TipoGastoDB.nombre == nombre).first()
    
    def search_by_nombre(self, nombre: str):
        """Buscar tipos de gasto que contengan el nombre"""
        return self.db.query(TipoGastoDB).filter(
            TipoGastoDB.nombre.like(f"%{nombre}%")
        ).all()