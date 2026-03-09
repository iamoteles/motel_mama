from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload
from config.security import get_password_hash
from repositories.usuario import UsuarioRepository
from schemas.usuario import UsuarioCreate, UsuarioUpdate
from models.usuario import UsuarioDB

class UsuarioService:
    def __init__(self, db: Session):
        self.db = db
        self.repository = UsuarioRepository(UsuarioDB, db)
    
    def get_all(self, skip: int = 0, limit: int = 100):
        return (
            self.db.query(UsuarioDB)
            .options(joinedload(UsuarioDB.perfil))  # ← incluye el objeto perfil
            .offset(skip)
            .limit(limit)
            .all()
        )
    
    def get_by_id(self, usuario_id: int):
        usuario = self.repository.get_by_id(usuario_id)
        if not usuario:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        return usuario
    
    def get_by_email(self, email: str):
        return self.repository.get_by_email(email)
    
    def create(self, usuario: UsuarioCreate):
        existing = self.repository.get_by_email(usuario.email)
        if existing:
            raise HTTPException(status_code=400, detail="El email ya está registrado")
        
        usuario_data = usuario.model_dump()
        password = usuario_data.pop("password")
        usuario_data["password_hash"] = get_password_hash(password)
        
        return self.repository.create(usuario_data)
    
    def update(self, usuario_id: int, usuario: UsuarioUpdate):
        if usuario.email:
            existing = self.repository.get_by_email(usuario.email)
            if existing and existing.id != usuario_id:
                raise HTTPException(status_code=400, detail="El email ya está en uso")

        update_data = usuario.model_dump(exclude_unset=True)
        updated = self.repository.update(usuario_id, update_data)
        if not updated:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        return updated

    def get_by_id_with_password(self, usuario_id: int):
        """Obtener usuario incluyendo el password_hash para verificación"""
        usuario = (
            self.db.query(UsuarioDB)
            .filter(UsuarioDB.id == usuario_id)
            .first()
        )
        if not usuario:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        return usuario

    def update_password(self, usuario_id: int, new_password_hash: str):
        """Actualizar solo la contraseña del usuario"""
        update_data = {"password_hash": new_password_hash}
        updated = self.repository.update(usuario_id, update_data)
        if not updated:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        return updated
    
    def delete(self, usuario_id: int):
        if not self.repository.delete(usuario_id):
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        return True