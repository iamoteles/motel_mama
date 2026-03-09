from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.tipo_gasto import TipoGastoRepository
from schemas.tipo_gasto import TipoGastoCreate, TipoGastoUpdate
from models.tipo_gasto import TipoGastoDB

class TipoGastoService:
    def __init__(self, db: Session):
        self.repository = TipoGastoRepository(TipoGastoDB, db)
    
    def get_all(self, skip: int = 0, limit: int = 100):
        """Obtener todos los tipos de gasto"""
        return self.repository.get_all(skip, limit)
    
    def get_activos(self):
        """Obtener solo tipos de gasto activos"""
        return self.repository.get_activos()
    
    def get_by_id(self, tipo_gasto_id: int):
        """Obtener tipo de gasto por ID"""
        tipo_gasto = self.repository.get_by_id(tipo_gasto_id)
        if not tipo_gasto:
            raise HTTPException(status_code=404, detail="Tipo de gasto no encontrado")
        return tipo_gasto
    
    def search_by_nombre(self, nombre: str):
        """Buscar tipos de gasto por nombre"""
        return self.repository.search_by_nombre(nombre)
    
    def create(self, tipo_gasto: TipoGastoCreate):
        """Crear nuevo tipo de gasto"""
        # Verificar si ya existe un tipo de gasto con el mismo nombre
        existing = self.repository.get_by_nombre(tipo_gasto.nombre)
        if existing:
            raise HTTPException(
                status_code=400,
                detail=f"Ya existe un tipo de gasto con el nombre '{tipo_gasto.nombre}'"
            )
        
        return self.repository.create(tipo_gasto.model_dump())
    
    def update(self, tipo_gasto_id: int, tipo_gasto: TipoGastoUpdate):
        """Actualizar tipo de gasto existente"""
        # Si se actualiza el nombre, verificar que no exista otro con ese nombre
        if tipo_gasto.nombre:
            existing = self.repository.get_by_nombre(tipo_gasto.nombre)
            if existing and existing.id != tipo_gasto_id:
                raise HTTPException(
                    status_code=400,
                    detail=f"Ya existe otro tipo de gasto con el nombre '{tipo_gasto.nombre}'"
                )
        
        update_data = tipo_gasto.model_dump(exclude_unset=True)
        updated = self.repository.update(tipo_gasto_id, update_data)
        if not updated:
            raise HTTPException(status_code=404, detail="Tipo de gasto no encontrado")
        return updated
    
    def delete(self, tipo_gasto_id: int):
        """Eliminar tipo de gasto"""
        if not self.repository.delete(tipo_gasto_id):
            raise HTTPException(status_code=404, detail="Tipo de gasto no encontrado")
        return True
    
    def soft_delete(self, tipo_gasto_id: int):
        """Desactivar tipo de gasto (soft delete)"""
        return self.update(tipo_gasto_id, TipoGastoUpdate(activo=0))
