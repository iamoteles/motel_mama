from pymysql.err import IntegrityError
from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.perfil import PerfilRepository
from models.perfil import PerfilDB
from schemas.perfil import PerfilCreate, PerfilResponse
from schemas.permiso import PermisoCreate
from models.permiso import PermisoDB
from typing import List
import json


class PerfilService:
    def __init__(self, db: Session):
        self.repo = PerfilRepository(PerfilDB, db)
        self.db = db

    def listar(self):
        return self.repo.get_all()

    def obtener(self, perfil_id: int):
        p = self.repo.get_by_id(perfil_id)
        if not p:
            raise HTTPException(404, "Perfil no encontrado")
        return p

    def crear(self, data: PerfilCreate, permisos: List[PermisoCreate]):
        if self.repo.get_by_nombre(data.nombre):
            raise HTTPException(400, "El nombre ya existe")
        p = self.repo.create(data.dict())
        for perm in permisos:
            perm.perfil_id = p.id
            perm.acciones = json.dumps(perm.acciones)  # ← agrega esta línea
            self.db.add(PermisoDB(**perm.dict()))
            try:
                self.db.commit()
            except IntegrityError as e:
                self.db.rollback()
                if "uk_perfil_modulo" in str(e):
                    raise HTTPException(400, f"Módulo ya existe para este perfil")
                raise
        return p

    def actualizar(self, perfil_id: int, data: PerfilCreate, permisos: List[PermisoCreate]):
        p = self.obtener(perfil_id)
        for k, v in data.dict().items():
            setattr(p, k, v)
        # borrar viejos
        self.db.query(PermisoDB).filter(PermisoDB.perfil_id == perfil_id).delete()
        # agregar nuevos
        for perm in permisos:
            perm.perfil_id = perfil_id
            self.db.add(PermisoDB(**perm.dict()))
            perm.acciones = json.dumps(perm.acciones)  # ← igual aquí
            self.db.add(PermisoDB(**perm.dict()))
            try:
                self.db.commit()
            except IntegrityError as e:
                self.db.rollback()
                if "uk_perfil_modulo" in str(e):
                    raise HTTPException(400, f"Módulo ya existe para este perfil")
                raise
        return p

    def eliminar(self, perfil_id: int):
        p = self.obtener(perfil_id)
        self.repo.delete(perfil_id)
        return True