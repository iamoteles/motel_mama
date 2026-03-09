from sqlalchemy.orm import Session
from repositories.arqueo import ArqueoRepository
from schemas.arqueo import ArqueoUpdate
from models.venta import VentaDB
from models.patio import PatioDB
from models.caja_menor import CajaMenorDB
from sqlalchemy import func

class ArqueoService:
    def __init__(self, db: Session):
        self.repository = ArqueoRepository(db)
        self.db = db
    
    def update(self, arqueo: ArqueoUpdate):
        """Actualizar el número de arqueo"""
        return self.repository.update_or_create(arqueo.numero)
    
    def get_current(self):
        """Obtener el arqueo actual"""
        return self.repository.get_current()
    
    def get_total_caja(self, arqueo_id: int) -> float:
        
        venta_total = self.db.query(func.coalesce(func.sum(VentaDB.total), 0)).filter(VentaDB.arqueo == arqueo_id).scalar()
        patio_total = self.db.query(func.coalesce(func.sum(PatioDB.total), 0)).filter(PatioDB.arqueo == arqueo_id).scalar()
        caja_menor_total = self.db.query(func.coalesce(func.sum(CajaMenorDB.monto), 0)).filter(CajaMenorDB.arqueo == arqueo_id).scalar()
        return float(venta_total + patio_total + caja_menor_total)
    
    def get_consolidado(self, arqueo_id: int):
        from sqlalchemy import func
        from models.patio import PatioDB
        from models.caja_menor import CajaMenorDB
        from models.venta import VentaDB
        from models.venta_producto import VentaProductoDB
        from models.gastos_proveedores import GastosProveedoresDB
        from models.gastos_otros import GastosOtrosDB
        from models.gastos_empleados import GastosEmpleadosDB
        from models.producto import ProductoDB
        from models.alimentar_producto import AlimentarProductoDB
        from models.gastos_proveedores_detallado import GastosProveedoresDetalladoDB

        # Patio
        patio_query = (
            self.db.query(
                ProductoDB.nombre.label("producto"),
                func.sum(PatioDB.cantidad).label("total_cantidad"),
                func.sum(PatioDB.total).label("total_venta")
            )
            .join(ProductoDB, ProductoDB.id == PatioDB.id_producto)
            .filter(PatioDB.arqueo == arqueo_id)
            .group_by(ProductoDB.nombre)
            .all()
        )
        patio_total = sum(p.total_venta for p in patio_query)

        # Caja Menor
        caja_menor_query = (
            self.db.query(CajaMenorDB.descripcion, CajaMenorDB.monto)
            .filter(CajaMenorDB.arqueo == arqueo_id)
            .all()
        )
        caja_menor_total = sum(c.monto for c in caja_menor_query)

        # Ventas
        ventas_query = (
            self.db.query(
                VentaDB.id_habitacion.label("habitacion"),
                VentaDB.entry_time,
                VentaDB.exit_time,
                VentaDB.duration_minutes,
                VentaDB.hourly_rate,
                VentaDB.products_total,
                VentaDB.total
            )
            .filter(VentaDB.arqueo == arqueo_id)
            .all()
        )

        venta_productos_query = (
            self.db.query(
                VentaProductoDB.id_venta,
                VentaProductoDB.product_code,
                VentaProductoDB.product_description,
                VentaProductoDB.quantity,
                VentaProductoDB.unit_price,
                VentaProductoDB.subtotal
            )
            .join(VentaDB, VentaDB.id == VentaProductoDB.id_venta)
            .filter(VentaDB.arqueo == arqueo_id)
            .all()
        )

        # Gastos Proveedores
        gastos_prov_query = (
            self.db.query(
                GastosProveedoresDB.factura,
                GastosProveedoresDB.monto,
                GastosProveedoresDB.credito
            )
            .filter(GastosProveedoresDB.arqueo == arqueo_id)
            .all()
        )
        gastos_prov_total_monto = sum(g.monto for g in gastos_prov_query)
        gastos_prov_total_credito = sum(g.credito for g in gastos_prov_query)

        # Gastos Otros
        gastos_otros_query = (
            self.db.query(
                GastosOtrosDB.descripcion,
                GastosOtrosDB.monto,
                GastosOtrosDB.credito
            )
            .filter(GastosOtrosDB.arqueo == arqueo_id)
            .all()
        )
        gastos_otros_total_monto = sum(g.monto for g in gastos_otros_query)
        gastos_otros_total_credito = sum(g.credito for g in gastos_otros_query)

        # Gastos Empleados
        gastos_emp_query = (
            self.db.query(
                GastosEmpleadosDB.descripcion,
                GastosEmpleadosDB.monto
            )
            .filter(GastosEmpleadosDB.arqueo == arqueo_id)
            .all()
        )
        gastos_emp_total = sum(g.monto for g in gastos_emp_query)

        # ✅ Alimentar Productos (salidas de stock)        
        alimentar_query = (
            self.db.query(
                ProductoDB.nombre.label("producto"),
                AlimentarProductoDB.cantidad_stock
            )
            .join(ProductoDB, ProductoDB.id == AlimentarProductoDB.id_producto)
            .filter(AlimentarProductoDB.arqueo == arqueo_id)
            .all()
        )

        # ✅ Gastos Proveedores Detallado
        gastos_prov_det_query = (
            self.db.query(
                GastosProveedoresDetalladoDB.product_description,
                GastosProveedoresDetalladoDB.quantity
            )
            .join(GastosProveedoresDB, GastosProveedoresDB.id == GastosProveedoresDetalladoDB.id_proveedor)
            .filter(GastosProveedoresDB.arqueo == arqueo_id)
            .all()
        )

        return {
            "arqueo_id": arqueo_id,
            "ingresos": {
                "patio": {
                    "productos": [
                        {
                            "producto": p.producto,
                            "total_cantidad": p.total_cantidad,
                            "total_venta": p.total_venta
                        }
                        for p in patio_query
                    ],
                    "total_general": patio_total
                },
                "caja_menor": {
                    "items": [
                        {"descripcion": c.descripcion, "monto": c.monto}
                        for c in caja_menor_query
                    ],
                    "total_general": caja_menor_total
                },
                "ventas": {
                    "habitaciones": [
                        {
                            "habitacion": v.habitacion,
                            "entry_time": v.entry_time,
                            "exit_time": v.exit_time,
                            "duration_minutes": v.duration_minutes,
                            "hourly_rate": v.hourly_rate,
                            "products_total": v.products_total,
                            "total": v.total
                        }
                        for v in ventas_query
                    ],
                    "productos": [
                        {
                            "id_venta": vp.id_venta,
                            "product_code": vp.product_code,
                            "product_description": vp.product_description,
                            "quantity": vp.quantity,
                            "unit_price": vp.unit_price,
                            "subtotal": vp.subtotal
                        }
                        for vp in venta_productos_query
                    ]
                }
            },
            "egresos": {
                "gastos_proveedores": {
                    "items": [
                        {"factura": g.factura, "monto": g.monto, "credito": g.credito}
                        for g in gastos_prov_query
                    ],
                    "total_monto": gastos_prov_total_monto,
                    "total_credito": gastos_prov_total_credito
                    },
                "gastos_proveedores_detallado": {
                    "items": [
                        {"product_description": g.product_description, "quantity": g.quantity}
                        for g in gastos_prov_det_query
                    ]
                },
                "gastos_otros": {
                    "items": [
                        {"descripcion": g.descripcion, "monto": g.monto, "credito": g.credito}
                        for g in gastos_otros_query
                    ],
                    "total_monto": gastos_otros_total_monto,
                    "total_credito": gastos_otros_total_credito
                },
                "gastos_empleados": {
                    "items": [
                        {"descripcion": g.descripcion, "monto": g.monto}
                        for g in gastos_emp_query
                    ],
                    "total": gastos_emp_total
                }
            },
            "alimentar_productos": {
                "items": [
                    {"producto": a.producto, "quantity": a.cantidad_stock}
                    for a in alimentar_query
                ]
            }
        }