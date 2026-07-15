from typing import Annotated, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, desc
from datetime import date, timedelta, datetime
from config.database import get_db
from config.security import TokenDep
from schemas.usuario import UsuarioResponse

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

DbSession = Annotated[Session, Depends(get_db)]

def get_current_user(token: TokenDep, db: DbSession):
    from services.auth import AuthService
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]


@router.get("/resumen")
def get_dashboard_resumen(
    dias: Optional[int] = Query(30, ge=7, le=365),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Obtener datos completos para el dashboard
    """
    try:
        from models.venta import VentaDB
        from models.venta_producto import VentaProductoDB
        from models.habitacion import HabitacionDB
        from models.producto import ProductoDB
        from models.patio import PatioDB
        
        fecha_fin = datetime.now()
        fecha_inicio = fecha_fin - timedelta(days=dias)
        
        # 1. CURVA DE ENTRADAS DIARIAS
        entradas_diarias = db.query(
            func.date(VentaDB.created_at).label('fecha'),
            func.count(VentaDB.id).label('total')
        ).filter(
            VentaDB.created_at >= fecha_inicio,
            VentaDB.created_at <= fecha_fin
        ).group_by(
            func.date(VentaDB.created_at)
        ).order_by(
            func.date(VentaDB.created_at)
        ).all()
        
        curva_entradas = [{
            "fecha": r.fecha.strftime('%Y-%m-%d'),
            "dia_semana": r.fecha.strftime('%a'),
            "total": int(r.total)
        } for r in entradas_diarias]
        
        # 2. PRODUCTOS MÁS VENDIDOS (Habitaciones + Patio)
        # Habitaciones
        prod_habitaciones = db.query(
            VentaProductoDB.product_code.label('codigo'),
            ProductoDB.nombre.label('nombre'),
            func.sum(VentaProductoDB.quantity).label('cantidad')
        ).join(
            ProductoDB, VentaProductoDB.product_code == ProductoDB.id
        ).join(
            VentaDB, VentaProductoDB.id_venta == VentaDB.id
        ).filter(
            VentaDB.created_at >= fecha_inicio,
            VentaDB.created_at <= fecha_fin
        ).group_by(
            VentaProductoDB.product_code,
            ProductoDB.nombre
        ).all()
        
        # Patio
        prod_patio = db.query(
            PatioDB.id_producto.label('codigo'),
            ProductoDB.nombre.label('nombre'),
            func.sum(PatioDB.cantidad).label('cantidad')
        ).join(
            ProductoDB, PatioDB.id_producto == ProductoDB.id
        ).filter(
            PatioDB.fecha_creacion >= fecha_inicio,
            PatioDB.fecha_creacion <= fecha_fin
        ).group_by(
            PatioDB.id_producto,
            ProductoDB.nombre
        ).all()
        
        # Combinar y sumar
        productos_dict = {}
        for p in prod_habitaciones:
            key = str(p.codigo)
            productos_dict[key] = {
                "codigo": key,
                "nombre": p.nombre,
                "cantidad": int(p.cantidad or 0),
                "cantidad_habitaciones": int(p.cantidad or 0),
                "cantidad_patio": 0
            }
        
        for p in prod_patio:
            key = str(p.codigo)
            if key in productos_dict:
                productos_dict[key]["cantidad"] += int(p.cantidad or 0)
                productos_dict[key]["cantidad_patio"] = int(p.cantidad or 0)
            else:
                productos_dict[key] = {
                    "codigo": key,
                    "nombre": p.nombre,
                    "cantidad": int(p.cantidad or 0),
                    "cantidad_habitaciones": 0,
                    "cantidad_patio": int(p.cantidad or 0)
                }
        
        productos_top = sorted(
            productos_dict.values(), 
            key=lambda x: x["cantidad"], 
            reverse=True
        )[:10]
        
        # 3. HABITACIONES MÁS VENDIDAS (más entradas)
        habitaciones_top = db.query(
            VentaDB.id_habitacion,
            HabitacionDB.nombre.label('nombre_habitacion'),
            func.count(VentaDB.id).label('total_entradas'),
            func.sum(VentaDB.total).label('total_ventas')
        ).join(
            HabitacionDB, VentaDB.id_habitacion == HabitacionDB.id
        ).filter(
            VentaDB.created_at >= fecha_inicio,
            VentaDB.created_at <= fecha_fin
        ).group_by(
            VentaDB.id_habitacion,
            HabitacionDB.nombre
        ).order_by(
            desc(func.count(VentaDB.id))
        ).limit(10).all()
        
        habitaciones_top_list = [{
            "id_habitacion": r.id_habitacion,
            "nombre": r.nombre_habitacion,
            "entradas": int(r.total_entradas),
            "ventas": float(r.total_ventas or 0)
        } for r in habitaciones_top]
        
        # 4. INDICADORES CLAVE (KPIs)
        total_entradas = db.query(func.count(VentaDB.id)).filter(
            VentaDB.created_at >= fecha_inicio,
            VentaDB.created_at <= fecha_fin
        ).scalar() or 0
        
        total_ventas = db.query(func.sum(VentaDB.total)).filter(
            VentaDB.created_at >= fecha_inicio,
            VentaDB.created_at <= fecha_fin
        ).scalar() or 0
        
        promedio_diario = total_entradas / dias if dias > 0 else 0
        
        # Comparar con período anterior
        fecha_inicio_ant = fecha_inicio - timedelta(days=dias)
        fecha_fin_ant = fecha_inicio
        
        entradas_anterior = db.query(func.count(VentaDB.id)).filter(
            VentaDB.created_at >= fecha_inicio_ant,
            VentaDB.created_at < fecha_inicio
        ).scalar() or 0
        
        variacion = ((total_entradas - entradas_anterior) / entradas_anterior * 100) if entradas_anterior > 0 else 0
        
        # 5. HORAS PICO (distribución por hora del día)
        horas_pico = db.query(
            func.hour(VentaDB.entry_time).label('hora'),
            func.count(VentaDB.id).label('total')
        ).filter(
            VentaDB.created_at >= fecha_inicio,
            VentaDB.created_at <= fecha_fin
        ).group_by(
            func.hour(VentaDB.entry_time)
        ).order_by(
            func.hour(VentaDB.entry_time)
        ).all()
        
        horas_pico_list = [{
            "hora": int(r.hora),
            "total": int(r.total)
        } for r in horas_pico]
        
        # 6. TIPO DE PAGO MÁS USADO
        tipos_pago = {
            "efectivo": db.query(func.sum(VentaDB.efectivo)).filter(
                VentaDB.created_at >= fecha_inicio,
                VentaDB.created_at <= fecha_fin
            ).scalar() or 0,
            "nequi": db.query(func.sum(VentaDB.nequi)).filter(
                VentaDB.created_at >= fecha_inicio,
                VentaDB.created_at <= fecha_fin
            ).scalar() or 0,
            "datafono": db.query(func.sum(VentaDB.datafono)).filter(
                VentaDB.created_at >= fecha_inicio,
                VentaDB.created_at <= fecha_fin
            ).scalar() or 0
        }
        
        total_pagos = sum(tipos_pago.values())
        tipos_pago_pct = {
            k: round((v / total_pagos * 100), 1) if total_pagos > 0 else 0 
            for k, v in tipos_pago.items()
        }
        
        return {
            "success": True,
            "periodo": {
                "dias": dias,
                "fecha_inicio": fecha_inicio.strftime('%Y-%m-%d'),
                "fecha_fin": fecha_fin.strftime('%Y-%m-%d')
            },
            "kpis": {
                "total_entradas": int(total_entradas),
                "total_ventas": float(total_ventas),
                "promedio_diario": round(promedio_diario, 1),
                "variacion_periodo_anterior": round(variacion, 1),
                "tendencia": "subio" if variacion > 0 else "bajo" if variacion < 0 else "igual"
            },
            "curva_entradas": curva_entradas,
            "productos_top": productos_top,
            "habitaciones_top": habitaciones_top_list,
            "horas_pico": horas_pico_list,
            "tipos_pago": tipos_pago_pct
        }
        
    except Exception as e:
        print(f"❌ Error en dashboard: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))