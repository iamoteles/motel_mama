from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.empleado import EmpleadoRepository
from schemas.empleado import EmpleadoCreate, EmpleadoUpdate
from models.empleado import EmpleadoDB

class EmpleadoService:
    def __init__(self, db: Session):
        self.repository = EmpleadoRepository(EmpleadoDB, db)
    
    def get_all(self, skip: int = 0, limit: int = 100):
        return self.repository.get_all(skip, limit)
    
    def get_activos(self):
        return self.repository.get_activos()
    
    def get_by_id(self, empleado_id: int):
        empleado = self.repository.get_by_id(empleado_id)
        if not empleado:
            raise HTTPException(status_code=404, detail="Empleado no encontrado")
        return empleado
    
    def create(self, empleado: EmpleadoCreate):
        return self.repository.create(empleado.model_dump())
    
    def update(self, empleado_id: int, empleado: EmpleadoUpdate):
        update_data = empleado.model_dump(exclude_unset=True)
        updated = self.repository.update(empleado_id, update_data)
        if not updated:
            raise HTTPException(status_code=404, detail="Empleado no encontrado")
        return updated
    
    def delete(self, empleado_id: int):
        if not self.repository.delete(empleado_id):
            raise HTTPException(status_code=404, detail="Empleado no encontrado")
        return True
