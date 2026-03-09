from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.proveedor import ProveedorRepository
from schemas.proveedor import ProveedorCreate, ProveedorUpdate
from models.proveedor import ProveedorDB

class ProveedorService:
    def __init__(self, db: Session):
        self.repository = ProveedorRepository(ProveedorDB, db)
    
    def get_all(self, skip: int = 0, limit: int = 100):
        """Obtener todos los proveedores"""
        return self.repository.get_all(skip, limit)
    
    def get_by_id(self, proveedor_id: int):
        """Obtener proveedor por ID"""
        proveedor = self.repository.get_by_id(proveedor_id)
        if not proveedor:
            raise HTTPException(status_code=404, detail="Proveedor no encontrado")
        return proveedor
    
    def create(self, proveedor: ProveedorCreate):
        """Crear nuevo proveedor"""
        # Validar NIT único si se proporciona
        if proveedor.nit:
            existing = self.repository.get_by_nit(proveedor.nit)
            if existing:
                raise HTTPException(
                    status_code=400, 
                    detail=f"Ya existe un proveedor con el NIT {proveedor.nit}"
                )
        
        return self.repository.create(proveedor.model_dump())
    
    def update(self, proveedor_id: int, proveedor: ProveedorUpdate):
        """Actualizar proveedor existente"""
        # Validar que el proveedor existe
        existing = self.repository.get_by_id(proveedor_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Proveedor no encontrado")
        
        # Validar NIT único si se está actualizando
        if proveedor.nit and proveedor.nit != "":
            nit_exists = self.repository.get_by_nit(proveedor.nit)
            if nit_exists and nit_exists.id != proveedor_id:
                raise HTTPException(
                    status_code=400,
                    detail=f"El NIT {proveedor.nit} ya está registrado"
                )
        
        # Excluir campos no establecidos y None
        update_data = proveedor.model_dump(exclude_unset=True, exclude_none=True)
        
        if not update_data:
            raise HTTPException(
                status_code=400,
                detail="No se proporcionaron campos para actualizar"
            )
        
        updated = self.repository.update(proveedor_id, update_data)
        return updated
    
    def delete(self, proveedor_id: int):
        """Eliminar proveedor"""
        if not self.repository.delete(proveedor_id):
            raise HTTPException(status_code=404, detail="Proveedor no encontrado")
        return True
    
    def get_activos(self):
        """Obtener proveedores activos"""
        return self.repository.get_activos()
    
    def get_by_nombre(self, nombre: str):
        """Buscar proveedores por nombre"""
        return self.repository.get_by_nombre(nombre)
    
    def activar_desactivar(self, proveedor_id: int, activo: bool):
        """Activar o desactivar proveedor"""
        proveedor = self.repository.get_by_id(proveedor_id)
        if not proveedor:
            raise HTTPException(status_code=404, detail="Proveedor no encontrado")
        
        update_data = {"activo": 1 if activo else 0}
        return self.repository.update(proveedor_id, update_data)