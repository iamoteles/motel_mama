from repositories.base import BaseRepository
from models.patio import PatioDB
from models.producto import ProductoDB
from sqlalchemy.orm import Session

class PatioRepository(BaseRepository[PatioDB]):
    def get_by_producto(self, id_producto: int):
        """Obtener patios por producto"""
        return self.db.query(PatioDB).filter(
            PatioDB.id_producto == id_producto
        ).all()
    
    def get_by_arqueo(self, arqueo: int):
        """Obtener patios por arqueo"""
        return self.db.query(PatioDB).filter(
            PatioDB.arqueo == arqueo
        ).all()
    
    def get_all_with_productos(self):
        """Obtener todos los patios con información del producto"""
        return self.db.query(
            PatioDB,
            ProductoDB.nombre,
            ProductoDB.precio
        ).join(
            ProductoDB, 
            PatioDB.id_producto == ProductoDB.id
        ).all()
    
    def get_by_arqueo_with_productos(self, arqueo: int):
        """Obtener patios por arqueo con información del producto"""
        return self.db.query(
            PatioDB,
            ProductoDB.nombre,
            ProductoDB.precio
        ).join(
            ProductoDB,
            PatioDB.id_producto == ProductoDB.id
        ).filter(
            PatioDB.arqueo == arqueo
        ).order_by(
            PatioDB.id.desc()
        ).all()