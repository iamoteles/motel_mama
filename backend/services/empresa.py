from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.empresa import EmpresaRepository
from schemas.empresa import EmpresaUpdate
from models.empresa import EmpresaDB

class EmpresaService:
    def __init__(self, db: Session):
        self.repository = EmpresaRepository(EmpresaDB, db)

    def get(self):
        empresa = self.repository.db.query(EmpresaDB).first()
        if not empresa:
            raise HTTPException(status_code=404, detail="No se encontró información de la empresa")
        return empresa

    def update(self, data: EmpresaUpdate):
        empresa = self.get()
        update_data = data.model_dump(exclude_unset=True)
        return self.repository.update(empresa.id, update_data)


# ─── FUNCIÓN SUELTA PARA USAR EN PDF SIN TOKEN ───
def get_empresa_raw(db: Session):
    empresa = db.query(EmpresaDB).first()
    if not empresa:
        return {
            "nombre": "MOTEL MAMA",
            "nit": "123456789-0",
            "direccion": "Via Juan Mina, Barranquilla",
            "telefono": "605 323 4567"
        }
    return {
        "nombre": empresa.nombre,
        "nit": empresa.nit,
        "direccion": empresa.direccion,
        "telefono": empresa.telefono
    }