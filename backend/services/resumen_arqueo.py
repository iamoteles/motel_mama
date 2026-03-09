from sqlalchemy import func
from sqlalchemy.orm import Session
from models.venta import VentaDB
from models.patio import PatioDB
from models.gastos_proveedores import GastosProveedoresDB
from models.gastos_empleados import GastosEmpleadosDB
from models.gastos_otros import GastosOtrosDB
from models.caja_menor import CajaMenorDB

class ResumenArqueoService:
    def __init__(self, db: Session):
        self.db = db

    # 2. Solo ventas
    def total_ventas(self, arqueo_id: int) -> float:
        return float(self.db.query(func.coalesce(func.sum(VentaDB.total), 0)).filter(VentaDB.arqueo == arqueo_id).scalar() or 0)

    # 3. Solo patio
    def total_patio(self, arqueo_id: int) -> float:
        return float(self.db.query(func.coalesce(func.sum(PatioDB.total), 0)).filter(PatioDB.arqueo == arqueo_id).scalar() or 0)

    # 4. Suma de valor de gastos (proveedor + empleados + otros)
    def total_egresos(self, arqueo_id: int) -> float:
        p = self.db.query(func.coalesce(func.sum(GastosProveedoresDB.monto), 0)).filter(GastosProveedoresDB.arqueo == arqueo_id).scalar() or 0
        e = self.db.query(func.coalesce(func.sum(GastosEmpleadosDB.monto), 0)).filter(GastosEmpleadosDB.arqueo == arqueo_id).scalar() or 0
        o = self.db.query(func.coalesce(func.sum(GastosOtrosDB.monto), 0)).filter(GastosOtrosDB.arqueo == arqueo_id).scalar() or 0
        return float(p + e + o)

    # 5. Suma de créditos (proveedor + otros)
    def total_creditos(self, arqueo_id: int) -> float:
        cp = self.db.query(func.coalesce(func.sum(GastosProveedoresDB.credito), 0)).filter(GastosProveedoresDB.arqueo == arqueo_id).scalar() or 0
        co = self.db.query(func.coalesce(func.sum(GastosOtrosDB.credito), 0)).filter(GastosOtrosDB.arqueo == arqueo_id).scalar() or 0
        return float(cp + co)

    # 1. Caja menor
    def total_caja_menor(self, arqueo_id: int) -> float:
        return float(self.db.query(func.coalesce(func.sum(CajaMenorDB.monto), 0)).filter(CajaMenorDB.arqueo == arqueo_id).scalar() or 0)