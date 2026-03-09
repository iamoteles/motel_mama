from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.permiso import PermisoRepository
from models.permiso import PermisoDB
from schemas.permiso import PermisoCreate, PermisoResponse
from typing import List
import json
from sqlalchemy.exc import IntegrityError

class PermisoService:
    def __init__(self, db: Session):
        self.repo = PermisoRepository(PermisoDB, db)
        self.db = db

    def crear_varios(self, permisos: List[PermisoCreate]) -> List[PermisoResponse]:
        creados = []
        try:
            for p in permisos:
                data = p.dict()
                data['acciones'] = json.dumps(data['acciones'])
                db_obj = self.repo.create(data)
                db_obj.acciones = json.loads(db_obj.acciones)
                creados.append(db_obj)
            self.db.commit()
        except IntegrityError as e:
            self.db.rollback()
            if "uk_perfil_modulo" in str(e.orig):
                raise HTTPException(400, f"El módulo ya existe para este perfil")
            raise
        return creados