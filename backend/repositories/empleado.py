from repositories.base import BaseRepository
from models.empleado import EmpleadoDB

class EmpleadoRepository(BaseRepository[EmpleadoDB]):
    def get_activos(self):
        return self.db.query(EmpleadoDB).filter(EmpleadoDB.activo == '1').all()
    
    def get_by_telefono(self, telefono: str):
        return self.db.query(EmpleadoDB).filter(EmpleadoDB.telefono == telefono).first()