# ==================== services/tipo_habitacion.py ====================
from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.tipo_habitacion import TipoHabitacionRepository
from schemas.tipo_habitacion import TipoHabitacionCreate, TipoHabitacionUpdate
from models.tipo_habitacion import TipoHabitacionDB

class TipoHabitacionService:
    def __init__(self, db: Session):
        self.repository = TipoHabitacionRepository(TipoHabitacionDB, db)
    
    def get_all(self, skip: int = 0, limit: int = 100):
        """Obtener todos los tipos de habitación"""
        return self.repository.get_all(skip, limit)
    
    def get_activos(self):
        """Obtener solo tipos de habitación activos"""
        return self.repository.get_activos()
    
    def get_by_id(self, tipo_habitacion_id: int):
        """Obtener tipo de habitación por ID"""
        tipo_habitacion = self.repository.get_by_id(tipo_habitacion_id)
        if not tipo_habitacion:
            raise HTTPException(status_code=404, detail="Tipo de habitación no encontrado")
        return tipo_habitacion
    
    def get_by_nombre(self, nombre: str):
        """Buscar tipo de habitación por nombre exacto"""
        tipo_habitacion = self.repository.get_by_nombre(nombre)
        if not tipo_habitacion:
            raise HTTPException(status_code=404, detail="Tipo de habitación no encontrado")
        return tipo_habitacion
    
    def search_by_nombre(self, nombre: str):
        """Buscar tipos de habitación que contengan el nombre"""
        return self.repository.search_by_nombre(nombre)
    
    def create(self, tipo_habitacion: TipoHabitacionCreate):
        """Crear nuevo tipo de habitación"""
        # Verificar que no exista un tipo de habitación con el mismo nombre
        existing = self.repository.get_by_nombre(tipo_habitacion.nombre)
        if existing:
            raise HTTPException(
                status_code=400, 
                detail=f"Ya existe un tipo de habitación con el nombre '{tipo_habitacion.nombre}'"
            )
        
        return self.repository.create(tipo_habitacion.model_dump())
    
    def update(self, tipo_habitacion_id: int, tipo_habitacion: TipoHabitacionUpdate):
        """Actualizar tipo de habitación existente"""
        # Si se actualiza el nombre, verificar que no exista otro con ese nombre
        if tipo_habitacion.nombre:
            existing = self.repository.get_by_nombre(tipo_habitacion.nombre)
            if existing and existing.id != tipo_habitacion_id:
                raise HTTPException(
                    status_code=400,
                    detail=f"Ya existe otro tipo de habitación con el nombre '{tipo_habitacion.nombre}'"
                )
        
        update_data = tipo_habitacion.model_dump(exclude_unset=True)
        updated = self.repository.update(tipo_habitacion_id, update_data)
        if not updated:
            raise HTTPException(status_code=404, detail="Tipo de habitación no encontrado")
        return updated
    
    def delete(self, tipo_habitacion_id: int):
        """Eliminar tipo de habitación"""
        if not self.repository.delete(tipo_habitacion_id):
            raise HTTPException(status_code=404, detail="Tipo de habitación no encontrado")
        return True
    
    def soft_delete(self, tipo_habitacion_id: int):
        """Desactivar tipo de habitación (soft delete)"""
        return self.update(tipo_habitacion_id, TipoHabitacionUpdate(activo=0))

