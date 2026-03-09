from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.patio import PatioRepository
from schemas.patio import PatioCreate
from models.patio import PatioDB
import datetime

class PatioService:
    def __init__(self, db: Session):
        self.repository = PatioRepository(PatioDB, db)
    
    def create(self, patio: PatioCreate):
        """Crear nuevo patio"""
        patio_data = patio.model_dump()
        patio_data['fecha_creacion'] = datetime.datetime.now()
        
        return self.repository.create(patio_data)
    
    def get_all_with_productos(self):
        """Obtener todos los patios con información del producto"""
        results = self.repository.get_all_with_productos()
        
        patios_con_productos = []
        for patio, nombre_producto, precio_producto in results:
            patio_dict = {
                "id": patio.id,
                "id_producto": patio.id_producto,
                "cantidad": patio.cantidad,
                "valor": patio.valor,
                "total": patio.total,
                "arqueo": patio.arqueo,
                "fecha_creacion": patio.fecha_creacion,
                "nombre_producto": nombre_producto,
                "precio_producto": precio_producto
            }
            patios_con_productos.append(patio_dict)
        
        return patios_con_productos
    
    def get_by_arqueo_with_productos(self, arqueo: int):
        """Obtener patios por arqueo con información del producto"""
        results = self.repository.get_by_arqueo_with_productos(arqueo)
        
        patios_con_productos = []
        for patio, nombre_producto, precio_producto in results:
            patio_dict = {
                "id": patio.id,
                "id_producto": patio.id_producto,
                "cantidad": patio.cantidad,
                "valor": patio.valor,
                "total": patio.total,
                "arqueo": patio.arqueo,
                "fecha_creacion": patio.fecha_creacion,
                "nombre_producto": nombre_producto,
                "precio_producto": precio_producto
            }
            patios_con_productos.append(patio_dict)
        
        return patios_con_productos
    
    def delete(self, patio_id: int):
        """Eliminar patio permanentemente"""
        if not self.repository.delete(patio_id):
            raise HTTPException(status_code=404, detail="Patio no encontrado")
        return True
