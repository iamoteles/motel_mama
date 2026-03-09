from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.alimentar_producto import AlimentarProductoRepository
from schemas.alimentar_producto import AlimentarProductoCreate, AlimentarProductoUpdate, AlimentarProductoConProductoResponse
from models.alimentar_producto import AlimentarProductoDB

class AlimentarProductoService:
    def __init__(self, db: Session):
        self.repository = AlimentarProductoRepository(AlimentarProductoDB, db)

    def get_all(self, skip: int = 0, limit: int = 100):
        return self.repository.get_all(skip, limit)

    def get_by_id(self, alimentar_id: int):
        registro = self.repository.get_by_id(alimentar_id)
        if not registro:
            raise HTTPException(status_code=404, detail="Registro no encontrado")
        return registro

    def get_by_producto(self, id_producto: int):
        return self.repository.get_by_producto(id_producto)
    
    def get_all_with_product_name(self, skip: int = 0, limit: int = 100):
        resultados = self.repository.get_all_with_product_name(skip, limit)
        return [
            AlimentarProductoConProductoResponse(
                id=row.AlimentarProductoDB.id,
                id_producto=row.AlimentarProductoDB.id_producto,
                cantidad_stock=row.AlimentarProductoDB.cantidad_stock,
                fecha_creacion=row.AlimentarProductoDB.fecha_creacion,
                arqueo=row.AlimentarProductoDB.arqueo,
                nombre_producto=row.nombre_producto
            )
            for row in resultados
        ]

    def get_by_producto_with_name(self, id_producto: int):
        resultados = self.repository.get_by_producto_with_name(id_producto)
        return [
            AlimentarProductoConProductoResponse(
                id=row.AlimentarProductoDB.id,
                id_producto=row.AlimentarProductoDB.id_producto,
                cantidad_stock=row.AlimentarProductoDB.cantidad_stock,
                fecha_creacion=row.AlimentarProductoDB.fecha_creacion,
                arqueo=row.AlimentarProductoDB.arqueo,
                nombre_producto=row.nombre_producto
            )
            for row in resultados
        ]
    
    def get_all_with_product_name_by_arqueo(
        self, arqueo: int, skip: int = 0, limit: int = 100
    ):
        return self.repository.get_all_with_product_name_by_arqueo(arqueo, skip, limit)

    def create(self, data: AlimentarProductoCreate):
        return self.repository.create(data.model_dump())

    def update(self, alimentar_id: int, data: AlimentarProductoUpdate):
        update_data = data.model_dump(exclude_unset=True)
        updated = self.repository.update(alimentar_id, update_data)
        if not updated:
            raise HTTPException(status_code=404, detail="Registro no encontrado")
        return updated

    def delete(self, alimentar_id: int):
        if not self.repository.delete(alimentar_id):
            raise HTTPException(status_code=404, detail="Registro no encontrado")
        return True