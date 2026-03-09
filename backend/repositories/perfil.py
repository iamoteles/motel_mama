from repositories.base import BaseRepository
from models.perfil import PerfilDB

class PerfilRepository(BaseRepository[PerfilDB]):
    def get_by_nombre(self, nombre: str):
        return self.db.query(PerfilDB).filter(PerfilDB.nombre == nombre).first()