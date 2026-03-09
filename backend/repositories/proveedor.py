from repositories.base import BaseRepository
from models.proveedor import ProveedorDB

class ProveedorRepository(BaseRepository[ProveedorDB]):
    def get_by_nit(self, nit: str):
        """Obtener proveedor por NIT"""
        return self.db.query(ProveedorDB).filter(ProveedorDB.nit == nit).first()
    
    def get_activos(self):
        """Obtener todos los proveedores activos"""
        return self.db.query(ProveedorDB).filter(ProveedorDB.activo == 1).all()
    
    def get_by_nombre(self, nombre: str):
        """Buscar proveedores por nombre (búsqueda parcial)"""
        return self.db.query(ProveedorDB).filter(
            ProveedorDB.nombre.like(f"%{nombre}%")
        ).all()