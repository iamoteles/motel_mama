from sqlalchemy.orm import Session
from models.arqueo import ArqueoDB

class ArqueoRepository:
    def __init__(self, db: Session):
        self.db = db
    
    def get_current(self):
        """Obtener el arqueo actual (primer registro)"""
        return self.db.query(ArqueoDB).first()
    
    def update_or_create(self, numero: int):
        """Actualizar el número de arqueo o crear si no existe"""
        arqueo = self.get_current()
        
        if arqueo:
            # Actualizar el existente
            arqueo.numero = numero
        else:
            # Crear nuevo si no existe
            arqueo = ArqueoDB(numero=numero)
            self.db.add(arqueo)
        
        self.db.commit()
        self.db.refresh(arqueo)
        return arqueo