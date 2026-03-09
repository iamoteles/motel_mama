# services/gastos_proveedores.py
from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.gastos_proveedores import GastosProveedoresRepository
from schemas.gastos_proveedores import GastosProveedoresCreate, GastosProveedoresResponse
from models.gastos_proveedores import GastosProveedoresDB
from repositories.gastos_proveedores_detallado import GastosProveedoresDetalladoRepository
from models.gastos_proveedores_detallado import GastosProveedoresDetalladoDB

class GastosProveedoresService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = GastosProveedoresRepository(GastosProveedoresDB, db)

    def _to_response(self, gp: GastosProveedoresDB) -> GastosProveedoresResponse:
        return GastosProveedoresResponse(
            id=gp.id,
            id_proveedor=gp.id_proveedor,
            nombre_proveedor=gp.proveedor.nombre,
            factura=gp.factura,
            monto=gp.monto,
            credito=gp.credito,
            arqueo=gp.arqueo,
            fecha_creacion=gp.fecha_creacion
        )

    def get_all(self, skip: int = 0, limit: int = 100):
        return [self._to_response(g) for g in self.repo.get_all(skip, limit)]

    def get_by_arqueo(self, arqueo_id: int):
        return [self._to_response(g) for g in self.repo.get_by_arqueo(arqueo_id)]

    def create(self, obj: GastosProveedoresCreate):
        return self._to_response(self.repo.create(obj.model_dump()))
    
    def crear_con_productos(self, data: dict):
        # 1. Datos principales
        id_proveedor = data["id_proveedor"]
        factura = data["factura"]
        monto = data["monto"]
        credito = data.get("credito", False)
        arqueo = data["arqueo"]
        productos = data.get("productos", [])

        # 2. Crear el gasto
        nuevo_gasto = self.repo.create({
            "id_proveedor": id_proveedor,
            "factura": factura,
            "monto": monto,
            "credito": credito,
            "arqueo": arqueo
        })

        # 3. Guardar productos en gastos_proveedores_detallado
        detalle_repo = GastosProveedoresDetalladoRepository(self.db)
        for prod in productos:
            detalle_repo.create({
                "id_proveedor": nuevo_gasto.id,
                "product_code": str(prod["code"]),
                "product_description": prod.get("description"),
                "quantity": int(prod["quantity"])
            })

        self.db.commit()
        return self._to_response(nuevo_gasto)
    
    def get_detalle_by_gasto(self, gasto_id: int):
        detalle_repo = GastosProveedoresDetalladoRepository(self.db)
        return detalle_repo.get_by_gasto(gasto_id)

    def delete(self, id: int):
        if not self.repo.delete(id):
            raise HTTPException(status_code=404, detail="Gasto no encontrado")