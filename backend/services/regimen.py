from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.regimen import RegimenRepository
from schemas.regimen import RegimenCreate, RegimenUpdate
from models.regimen import RegimenDB

class RegimenService:
    def __init__(self, db: Session):
        self.repository = RegimenRepository(RegimenDB, db)

    def get_all(self):
        return self.repository.get_all()

    def get_activos(self):
        return self.repository.get_activos()

    def get_by_id(self, regimen_id: int):
        regimen = self.repository.get_by_id(regimen_id)
        if not regimen:
            raise HTTPException(status_code=404, detail="Régimen no encontrado")
        return regimen

    def create(self, regimen: RegimenCreate):
        return self.repository.create(regimen.model_dump())

    def update(self, regimen_id: int, regimen: RegimenUpdate):
        updated = self.repository.update(regimen_id, regimen.model_dump(exclude_unset=True))
        if not updated:
            raise HTTPException(status_code=404, detail="Régimen no encontrado")
        return updated

    def delete(self, regimen_id: int):
        if not self.repository.delete(regimen_id):
            raise HTTPException(status_code=404, detail="Régimen no encontrado")
        return True