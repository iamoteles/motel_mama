from repositories.base import BaseRepository
from models.alimentar_producto import AlimentarProductoDB
from sqlalchemy.orm import joinedload
from models.producto import ProductoDB
from sqlalchemy import func

class AlimentarProductoRepository(BaseRepository[AlimentarProductoDB]):
    def get_by_producto(self, id_producto: int):
        return self.db.query(AlimentarProductoDB).filter(
            AlimentarProductoDB.id_producto == id_producto
        ).all()
    
    def get_by_producto_with_name(self, id_producto: int):
            return (
                self.db.query(AlimentarProductoDB, ProductoDB.nombre.label("nombre_producto"))
                .join(ProductoDB, AlimentarProductoDB.id_producto == ProductoDB.id)
                .filter(AlimentarProductoDB.id_producto == id_producto)
                .all()
            )

    def get_all_with_product_name(self, skip: int = 0, limit: int = 100):
        return (
            self.db.query(AlimentarProductoDB, ProductoDB.nombre.label("nombre_producto"))
            .join(ProductoDB, AlimentarProductoDB.id_producto == ProductoDB.id)
            .offset(skip)
            .limit(limit)
            .all()
        )

    def get_all_with_product_name_by_arqueo(
    self, arqueo: int, skip: int = 0, limit: int = 100
    ):
        return (
            self.db.query(
                AlimentarProductoDB.id,
                AlimentarProductoDB.id_producto,
                AlimentarProductoDB.cantidad_stock,
                AlimentarProductoDB.arqueo,
                AlimentarProductoDB.fecha_creacion,   # ← AÑADE ESTO
                ProductoDB.nombre.label("nombre_producto")
            )
            .join(ProductoDB, AlimentarProductoDB.id_producto == ProductoDB.id)
            .filter(AlimentarProductoDB.arqueo == arqueo)
            .offset(skip)
            .limit(limit)
            .all()
        )