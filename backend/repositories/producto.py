from repositories.base import BaseRepository
from models.producto import ProductoDB
from sqlalchemy import or_

class ProductoRepository(BaseRepository[ProductoDB]):
    def get_by_codigo(self, codigo: str):
        # Buscar por el campo correcto según tu modelo
        # Puede ser 'codigo', 'nombre', o el campo que uses como código
        return self.db.query(self.model).filter(
            self.model.nombre == codigo  # O self.model.codigo si tienes ese campo
        ).first()
    
    def get_activos(self):
        """Obtener solo productos activos"""
        return self.db.query(ProductoDB).filter(ProductoDB.activo == 1).all()
    
    def get_by_nombre(self, nombre: str):
        """Buscar producto por nombre exacto"""
        return self.db.query(ProductoDB).filter(ProductoDB.nombre == nombre).first()
    
    def search_by_nombre(self, nombre: str):
        """Buscar productos que contengan el nombre"""
        return self.db.query(ProductoDB).filter(
            ProductoDB.nombre.like(f"%{nombre}%")
        ).all()
    
    def get_bajo_stock(self, limite: int = 10):
        """Obtener productos con stock bajo"""
        return self.db.query(ProductoDB).filter(ProductoDB.stock <= limite).all()
    
    def get_sin_stock(self):
        """Obtener productos sin stock"""
        return self.db.query(ProductoDB).filter(ProductoDB.stock == 0).all()
    
    def actualizar_stock(self, producto_id: int, cantidad: int):
        """Actualizar el stock de un producto"""
        producto = self.get_by_id(producto_id)
        if producto:
            producto.stock += cantidad
            self.db.commit()
            self.db.refresh(producto)
            return producto
        return None
    
    def reducir_stock(self, producto_id: int, cantidad: int):
        """Reducir el stock de un producto (para ventas)"""
        producto = self.get_by_id(producto_id)
        if producto and producto.stock >= cantidad:
            producto.stock -= cantidad
            self.db.commit()
            self.db.refresh(producto)
            return producto
        return None
    
    def actualizar_cantidad(self, producto_id: int, cantidad: int):
        """Actualizar la cantidad de un producto (agregar"""
        producto = self.get_by_id(producto_id)
        if producto:
            producto.cantidad += cantidad
            self.db.commit()
            self.db.refresh(producto)
            return producto
        return None

    def reducir_cantidad(self, producto_id: int, cantidad: int):
        """Reducir la cantidad de un producto"""
        producto = self.get_by_id(producto_id)
        if producto and producto.cantidad >= cantidad:
            producto.cantidad -= cantidad
            self.db.commit()
            self.db.refresh(producto)
            return producto
        return None