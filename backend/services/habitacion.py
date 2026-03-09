# ==================== services/habitacion.py ====================
from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.habitacion import HabitacionRepository
from schemas.habitacion import HabitacionCreate, HabitacionUpdate, HabitacionResponse
from models.habitacion import HabitacionDB

class HabitacionService:
    def __init__(self, db: Session):
        self.repository = HabitacionRepository(HabitacionDB, db)
    
    def _map_to_response(self, habitacion: HabitacionDB) -> HabitacionResponse:
        """Mapea un objeto HabitacionDB a un HabitacionResponse, incluyendo el nombre del tipo."""
        if not habitacion:
            return None
            
        response_data = habitacion.__dict__
        # Accedemos al nombre a través de la relación 'tipo_habitacion'
        response_data['nombre_tipo_habitacion'] = habitacion.tipo_habitacion.nombre
        
        return HabitacionResponse.model_validate(response_data)

    def get_all(self, skip: int = 0, limit: int = 100):
        habitaciones = self.repository.get_all(skip, limit)
        return [self._map_to_response(h) for h in habitaciones]

    def get_activos(self):
        habitaciones = self.repository.get_activos()
        return [self._map_to_response(h) for h in habitaciones]
        
    def get_by_id(self, habitacion_id: int):
        habitacion = self.repository.get_by_id(habitacion_id)
        if not habitacion:
            raise HTTPException(status_code=404, detail="Habitación no encontrada")
        return self._map_to_response(habitacion)

    def create(self, habitacion: HabitacionCreate):
        existing = self.repository.get_by_nombre(habitacion.nombre)
        if existing:
            raise HTTPException(
                status_code=400,
                detail=f"Ya existe una habitación con el nombre '{habitacion.nombre}'"
            )
        
        db_habitacion = self.repository.create(habitacion.model_dump())
        # Para la respuesta, volvemos a consultar para obtener la relación
        return self.get_by_id(db_habitacion.id)

    def update(self, habitacion_id: int, habitacion: HabitacionUpdate):
        if habitacion.nombre:
            existing = self.repository.get_by_nombre(habitacion.nombre)
            if existing and existing.id != habitacion_id:
                raise HTTPException(
                    status_code=400,
                    detail=f"Ya existe otra habitación con el nombre '{habitacion.nombre}'"
                )
        
        update_data = habitacion.model_dump(exclude_unset=True)
        updated = self.repository.update(habitacion_id, update_data)
        if not updated:
            raise HTTPException(status_code=404, detail="Habitación no encontrada")
        
        # Volvemos a consultar para obtener la relación actualizada en la respuesta
        return self.get_by_id(habitacion_id)

    def delete(self, habitacion_id: int):
        if not self.repository.delete(habitacion_id):
            raise HTTPException(status_code=404, detail="Habitación no encontrada")
        return True
    
    def soft_delete(self, habitacion_id: int):
        return self.update(habitacion_id, HabitacionUpdate(activo=0))