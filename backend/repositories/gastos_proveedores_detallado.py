from sqlalchemy.orm import Session
from models.gastos_proveedores_detallado import GastosProveedoresDetalladoDB
from repositories.base import BaseRepository

class GastosProveedoresDetalladoRepository(BaseRepository[GastosProveedoresDetalladoDB]):
    def __init__(self, db: Session):
        super().__init__(GastosProveedoresDetalladoDB, db)

    def get_by_gasto(self, gasto_id: int):
        return (
            self.db.query(GastosProveedoresDetalladoDB)
            .filter(GastosProveedoresDetalladoDB.id_proveedor == gasto_id)
            .all()
        )