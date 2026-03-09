from repositories.base import BaseRepository
from models.regimen import RegimenDB

class RegimenRepository(BaseRepository[RegimenDB]):
    def get_activos(self):
        return self.db.query(RegimenDB).filter(RegimenDB.activo == 1).all()