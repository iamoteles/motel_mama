from sqlalchemy.orm import Session

class EstadoHabitacionRepository:
    def __init__(self, db: Session):
        self.db = db
        from models.estado_habitacion import EstadoHabitacionDB
        self.model = EstadoHabitacionDB
    
    def get_by_habitacion(self, id_habitacion: int):
        """Obtener estado de una habitación específica"""
        return self.db.query(self.model).filter(
            self.model.id_habitacion == id_habitacion
        ).first()
    
    def get_all_estados(self):
        """Obtener todos los estados de habitaciones"""
        return self.db.query(self.model).all()
    
    def get_by_id(self, id: int):
        """Obtener por ID"""
        return self.db.query(self.model).filter(self.model.id == id).first()
    
    def get_all(self):
        """Obtener todos"""
        return self.db.query(self.model).all()
    
    def create(self, data: dict):
        """Crear nuevo"""
        nuevo = self.model(**data)
        self.db.add(nuevo)
        self.db.commit()
        self.db.refresh(nuevo)
        return nuevo
    
    def update(self, id: int, data: dict):
        """Actualizar"""
        obj = self.get_by_id(id)
        if obj:
            for key, value in data.items():
                setattr(obj, key, value)
            self.db.commit()
            self.db.refresh(obj)
        return obj
    
    def delete(self, id: int):
        """Eliminar"""
        obj = self.get_by_id(id)
        if obj:
            self.db.delete(obj)
            self.db.commit()
            return True
        return False