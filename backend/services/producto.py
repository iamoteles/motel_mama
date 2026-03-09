from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.producto import ProductoRepository
from schemas.producto import ProductoCreate, ProductoUpdate, ProductoResponse, ProductoStockResponse
from models.producto import ProductoDB

class ProductoService:
    def __init__(self, db: Session):
        self.repository = ProductoRepository(ProductoDB, db)
    
    def calcular_precio_con_iva(self, precio_str: str, iva: int) -> float:
        """Calcular precio con IVA incluido"""
        try:
            precio = float(precio_str.replace(',', '.'))
            return precio * (1 + iva / 100)
        except:
            return 0.0
    
    def get_all(self, skip: int = 0, limit: int = 100):
        """Obtener todos los productos con precio calculado con IVA"""
        productos = self.repository.get_all(skip, limit)
        for producto in productos:
            producto.precio_con_iva = self.calcular_precio_con_iva(producto.precio, producto.iva)
        return productos
    
    def get_activos(self):
        """Obtener solo productos activos"""
        productos = self.repository.get_activos()
        for producto in productos:
            producto.precio_con_iva = self.calcular_precio_con_iva(producto.precio, producto.iva)
        return productos
    
    def get_by_id(self, producto_id: int):
        """Obtener producto por ID con precio calculado"""
        producto = self.repository.get_by_id(producto_id)
        if not producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        producto.precio_con_iva = self.calcular_precio_con_iva(producto.precio, producto.iva)
        return producto
    
    def search_by_nombre(self, nombre: str):
        """Buscar productos por nombre"""
        return self.repository.search_by_nombre(nombre)
    
    def create(self, producto: ProductoCreate):
        """Crear nuevo producto"""
        # Verificar si ya existe un producto con el mismo nombre
        existing = self.repository.get_by_nombre(producto.nombre)
        if existing:
            raise HTTPException(
                status_code=400,
                detail=f"Ya existe un producto con el nombre '{producto.nombre}'"
            )
        
        return self.repository.create(producto.model_dump())
    
    def update(self, producto_id: int, producto: ProductoUpdate):
        """Actualizar producto existente"""
        # Si se actualiza el nombre, verificar que no exista otro con ese nombre
        if producto.nombre:
            existing = self.repository.get_by_nombre(producto.nombre)
            if existing and existing.id != producto_id:
                raise HTTPException(
                    status_code=400,
                    detail=f"Ya existe otro producto con el nombre '{producto.nombre}'"
                )
        
        update_data = producto.model_dump(exclude_unset=True)
        updated = self.repository.update(producto_id, update_data)
        if not updated:
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        return updated
    
    def delete(self, producto_id: int):
        """Eliminar producto"""
        if not self.repository.delete(producto_id):
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        return True
    
    def soft_delete(self, producto_id: int):
        """Desactivar producto (soft delete)"""
        return self.update(producto_id, ProductoUpdate(activo=0))
    
    def get_bajo_stock(self, limite: int = 10):
        """Obtener productos con stock bajo"""
        productos = self.repository.get_bajo_stock(limite)
        return [
            ProductoStockResponse(
                id=p.id,
                nombre=p.nombre,
                stock=p.stock,
                cantidad=p.cantidad,
                estado="Bajo" if p.stock <= limite else "Normal"
            )
            for p in productos
        ]
    
    def get_sin_stock(self):
        """Obtener productos sin stock"""
        productos = self.repository.get_sin_stock()
        return [
            ProductoStockResponse(
                id=p.id,
                nombre=p.nombre,
                stock=p.stock,
                cantidad=p.cantidad,
                estado="Agotado"
            )
            for p in productos
        ]
    
    def actualizar_stock(self, producto_id: int, cantidad: int):
        """Agregar stock a un producto"""
        producto = self.repository.actualizar_stock(producto_id, cantidad)
        if not producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        return producto
    
    def reducir_stock(self, producto_id: int, cantidad: int):
        """Reducir stock de un producto (venta)"""
        producto = self.repository.reducir_stock(producto_id, cantidad)
        if not producto:
            raise HTTPException(
                status_code=400,
                detail="Stock insuficiente o producto no encontrado"
            )
        return producto
    def actualizar_cantidad(self, producto_id: int, cantidad: int):
        """Agregar cantidad a un producto"""
        producto = self.repository.actualizar_cantidad(producto_id, cantidad)
        if not producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        return producto

    def reducir_cantidad(self, producto_id: int, cantidad: int):
        """Reducir cantidad de un producto"""
        producto = self.repository.reducir_cantidad(producto_id, cantidad)
        if not producto:
            raise HTTPException(
                status_code=400,
                detail="Cantidad insuficiente o producto no encontrado"
            )
        return producto