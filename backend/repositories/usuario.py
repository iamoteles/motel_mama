from repositories.base import BaseRepository
from models.usuario import UsuarioDB

class UsuarioRepository(BaseRepository[UsuarioDB]):
    def get_by_email(self, email: str):
        return self.db.query(UsuarioDB).filter(UsuarioDB.email == email).first()
    
    def get_activos(self):
        return self.db.query(UsuarioDB).filter(UsuarioDB.activo == True).all()