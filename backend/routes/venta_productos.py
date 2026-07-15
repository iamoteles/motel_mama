from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, cast, String
from datetime import date, timedelta, datetime
from pydantic import BaseModel, EmailStr
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from io import BytesIO, StringIO
import pandas as pd
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.enums import TA_CENTER
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication
from apscheduler.triggers.cron import CronTrigger
from config.database import get_db
from config.security import TokenDep
from schemas.usuario import UsuarioResponse

router = APIRouter(prefix="/ventas/productos", tags=["Venta Productos"])

DbSession = Annotated[Session, Depends(get_db)]

def get_current_user(token: TokenDep, db: DbSession):
    from services.auth import AuthService
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

# Configuración de email
EMAIL_CONFIG = {
    "smtp_host": "smtp.gmail.com",
    "smtp_port": 587,
     "smtp_user": "iamoteles@gmail.com",
    "smtp_password": "hqteusodnokxqzep",
    "from_email": "iamoteles@gmail.com",
    "from_name": "Motel mama - Sistema de Reportes"
}

try:
    from routes.reportes_programados import scheduler
except ImportError:
    from apscheduler.schedulers.asyncio import AsyncIOScheduler
    scheduler = AsyncIOScheduler()


class EnviarEmailVentaProductosRequest(BaseModel):
    destinatarios: List[EmailStr]
    mensaje: str = ""
    fecha_inicio: Optional[date] = None
    fecha_fin: Optional[date] = None
    arqueo: Optional[int] = None
    producto_id: Optional[str] = None


class ProgramarReporteVentaProductosRequest(BaseModel):
    frecuencia: str
    emails: List[EmailStr]
    hora: str
    arqueo: Optional[int] = None
    producto_id: Optional[str] = None


def get_reporte_query(db: Session, fecha_inicio=None, fecha_fin=None, arqueo=None, producto_id=None):
    """
    Función centralizada para obtener la consulta de venta de productos.
    Incluye ventas de habitaciones (venta_producto) y ventas de patio (patio).
    """
    from models.venta import VentaDB
    from models.venta_producto import VentaProductoDB
    from models.patio import PatioDB
    from models.producto import ProductoDB
    
    # Subquery para ventas de habitaciones
    ventas_habitaciones = db.query(
        VentaProductoDB.product_code.label('codigo'),
        func.sum(VentaProductoDB.quantity).label('cantidad_hab'),
        func.sum(VentaProductoDB.subtotal).label('total_hab')
    ).join(
        VentaDB, VentaProductoDB.id_venta == VentaDB.id
    )
    
    # Aplicar filtros a habitaciones
    if arqueo:
        ventas_habitaciones = ventas_habitaciones.filter(VentaDB.arqueo == arqueo)
    elif fecha_inicio and fecha_fin:
        fecha_fin_ajustada = fecha_fin + timedelta(days=1)
        ventas_habitaciones = ventas_habitaciones.filter(
            and_(
                VentaDB.created_at >= fecha_inicio,
                VentaDB.created_at < fecha_fin_ajustada
            )
        )
    
    if producto_id:
        ventas_habitaciones = ventas_habitaciones.filter(VentaProductoDB.product_code == producto_id)
    
    ventas_habitaciones = ventas_habitaciones.group_by(
        VentaProductoDB.product_code
    ).subquery()
    
    # Subquery para ventas de patio
    ventas_patio = db.query(
        cast(PatioDB.id_producto, String).label('codigo'),
        func.sum(PatioDB.cantidad).label('cantidad_patio'),
        func.sum(PatioDB.total).label('total_patio')
    )
    
    # Aplicar filtros a patio
    if arqueo:
        ventas_patio = ventas_patio.filter(PatioDB.arqueo == arqueo)
    elif fecha_inicio and fecha_fin:
        fecha_fin_ajustada = fecha_fin + timedelta(days=1)
        ventas_patio = ventas_patio.filter(
            and_(
                PatioDB.fecha_creacion >= fecha_inicio,
                PatioDB.fecha_creacion < fecha_fin_ajustada
            )
        )
    
    if producto_id:
        ventas_patio = ventas_patio.filter(PatioDB.id_producto == int(producto_id))
    
    ventas_patio = ventas_patio.group_by(
        PatioDB.id_producto
    ).subquery()
    
    # Query principal: unir ambas fuentes
    query = db.query(
        ProductoDB.id.label('product_id'),
        ProductoDB.nombre.label('nombre_producto'),
        func.coalesce(ventas_habitaciones.c.cantidad_hab, 0).label('cantidad_habitaciones'),
        func.coalesce(ventas_habitaciones.c.total_hab, 0).label('total_habitaciones'),
        func.coalesce(ventas_patio.c.cantidad_patio, 0).label('cantidad_patio'),
        func.coalesce(ventas_patio.c.total_patio, 0).label('total_patio')
    ).outerjoin(
        ventas_habitaciones, cast(ProductoDB.id, String) == ventas_habitaciones.c.codigo
    ).outerjoin(
        ventas_patio, cast(ProductoDB.id, String) == ventas_patio.c.codigo
    )
    
    # Solo productos que tienen ventas en alguna de las dos fuentes
    query = query.filter(
        (ventas_habitaciones.c.cantidad_hab != None) | (ventas_patio.c.cantidad_patio != None)
    )
    
    # Si se filtra por producto específico
    if producto_id:
        query = query.filter(cast(ProductoDB.id, String) == producto_id)
    
    query = query.order_by(ProductoDB.nombre)
    
    resultados = query.all()
    
    # Calcular totales
    data = []
    for r in resultados:
        cantidad_total = int(r.cantidad_habitaciones or 0) + int(r.cantidad_patio or 0)
        total_venta = float(r.total_habitaciones or 0) + float(r.total_patio or 0)
        
        data.append({
            "product_code": str(r.product_id),
            "nombre_producto": r.nombre_producto,
            "cantidad_habitaciones": int(r.cantidad_habitaciones or 0),
            "total_habitaciones": float(r.total_habitaciones or 0),
            "cantidad_patio": int(r.cantidad_patio or 0),
            "total_patio": float(r.total_patio or 0),
            "cantidad_total": cantidad_total,
            "total_venta": total_venta
        })
    
    return data


@router.get("/reporte")
def get_reporte_venta_productos(
    fecha_inicio: Optional[date] = Query(None),
    fecha_fin: Optional[date] = Query(None),
    arqueo: Optional[int] = Query(None),
    producto_id: Optional[str] = Query(None),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Endpoint único para consultar ventas de productos.
    Incluye ventas de habitaciones y ventas de patio.
    Soporta 4 combinaciones:
    1. Solo fechas (rango)
    2. Fechas + producto específico
    3. Solo arqueo
    4. Arqueo + producto específico
    """
    try:
        # Validación: si hay arqueo, ignorar fechas
        if arqueo:
            fecha_inicio = None
            fecha_fin = None
        elif not fecha_inicio or not fecha_fin:
            # Default: últimos 30 días
            fecha_fin = date.today() + timedelta(days=1)
            fecha_inicio = fecha_fin - timedelta(days=30)
        
        resultados = get_reporte_query(db, fecha_inicio, fecha_fin, arqueo, producto_id)
        
        return {
            "success": True,
            "total": len(resultados),
            "filtros": {
                "fecha_inicio": fecha_inicio.isoformat() if fecha_inicio else None,
                "fecha_fin": fecha_fin.isoformat() if fecha_fin else None,
                "arqueo": arqueo,
                "producto_id": producto_id
            },
            "data": resultados
        }
        
    except Exception as e:
        print(f"❌ Error obteniendo reporte de venta productos: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/exportar")
def exportar_venta_productos(
    formato: str = Query("excel", regex="^(csv|excel|pdf)$"),
    fecha_inicio: Optional[date] = Query(None),
    fecha_fin: Optional[date] = Query(None),
    arqueo: Optional[int] = Query(None),
    producto_id: Optional[str] = Query(None),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Exportar reporte de venta de productos
    Formatos: csv, excel, pdf
    """
    try:
        # Obtener datos
        if arqueo:
            fecha_inicio = None
            fecha_fin = None
        elif not fecha_inicio or not fecha_fin:
            fecha_fin = date.today() + timedelta(days=1)
            fecha_inicio = fecha_fin - timedelta(days=30)
        
        resultados = get_reporte_query(db, fecha_inicio, fecha_fin, arqueo, producto_id)
        
        # Nombre base del archivo
        if arqueo:
            filename_base = f"venta_productos_arqueo_{arqueo}_{date.today().strftime('%Y%m%d')}"
        else:
            filename_base = f"venta_productos_{date.today().strftime('%Y%m%d')}"
        
        # CSV
        if formato == "csv":
            output = StringIO()
            output.write("Código Producto,Nombre Producto,Cantidad Habitaciones,Cantidad Patio,Cantidad Total,Total Habitaciones,Total Patio,Total Venta\n")
            
            for r in resultados:
                output.write(f"{r['product_code']},"
                           f"{r['nombre_producto']},"
                           f"{r['cantidad_habitaciones']},"
                           f"{r['cantidad_patio']},"
                           f"{r['cantidad_total']},"
                           f"{r['total_habitaciones']:.2f},"
                           f"{r['total_patio']:.2f},"
                           f"{r['total_venta']:.2f}\n")
            
            output.seek(0)
            return StreamingResponse(
                iter([output.getvalue()]),
                media_type="text/csv",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.csv"}
            )
        
        # EXCEL
        elif formato == "excel":
            df = pd.DataFrame([{
                "Código Producto": r['product_code'],
                "Nombre Producto": r['nombre_producto'],
                "Cantidad Habitaciones": r['cantidad_habitaciones'],
                "Cantidad Patio": r['cantidad_patio'],
                "Cantidad Total": r['cantidad_total'],
                "Total Habitaciones": r['total_habitaciones'],
                "Total Patio": r['total_patio'],
                "Total Venta": r['total_venta']
            } for r in resultados])
            
            buffer = BytesIO()
            with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
                df.to_excel(writer, index=False, sheet_name="Venta Productos")
            buffer.seek(0)
            
            return StreamingResponse(
                buffer,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.xlsx"}
            )
        
        # PDF
        elif formato == "pdf":
            buffer = generar_pdf_venta_productos(resultados, fecha_inicio, fecha_fin, arqueo, producto_id)
            return StreamingResponse(
                buffer,
                media_type="application/pdf",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.pdf"}
            )
            
    except Exception as e:
        print(f"❌ Error exportando venta productos: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


def generar_pdf_venta_productos(resultados, fecha_inicio, fecha_fin, arqueo, producto_id):
    """Generar PDF del reporte de venta de productos"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(letter), topMargin=0.5*inch, bottomMargin=0.5*inch)
    elements = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        textColor=colors.HexColor('#1f2937'),
        spaceAfter=20,
        alignment=TA_CENTER
    )
    
    elements.append(Paragraph("Reporte de Venta de Productos", title_style))
    elements.append(Spacer(1, 0.2*inch))
    
    # Información de filtros
    info_style = styles['Normal']
    if arqueo:
        elements.append(Paragraph(f"<b>Arqueo:</b> {arqueo}", info_style))
    elif fecha_inicio and fecha_fin:
        elements.append(Paragraph(f"<b>Período:</b> {fecha_inicio} a {fecha_fin}", info_style))
    
    if producto_id:
        elements.append(Paragraph(f"<b>Producto:</b> ID {producto_id}", info_style))
    
    elements.append(Paragraph(f"<b>Fecha de generación:</b> {datetime.now().strftime('%d/%m/%Y %H:%M')}", info_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Tabla
    data = [['#', 'Código', 'Producto', 'Cant. Hab.', 'Cant. Patio', 'Cant. Total', 'Total Venta']]
    
    total_cantidad_hab = 0
    total_cantidad_patio = 0
    total_cantidad = 0
    total_venta = 0
    
    for idx, r in enumerate(resultados, 1):
        data.append([
            str(idx),
            r['product_code'],
            r['nombre_producto'],
            str(r['cantidad_habitaciones']),
            str(r['cantidad_patio']),
            str(r['cantidad_total']),
            f"${r['total_venta']:,.0f}"
        ])
        total_cantidad_hab += r['cantidad_habitaciones']
        total_cantidad_patio += r['cantidad_patio']
        total_cantidad += r['cantidad_total']
        total_venta += r['total_venta']
    
    # Totales
    data.append(['', '', 'TOTALES:', str(total_cantidad_hab), str(total_cantidad_patio), str(total_cantidad), f"${total_venta:,.0f}"])
    
    table = Table(data, colWidths=[0.4*inch, 0.8*inch, 3.5*inch, 0.9*inch, 0.9*inch, 0.9*inch, 1.2*inch])
    
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3b82f6')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
        ('TOPPADDING', (0, 0), (-1, 0), 10),
        ('BACKGROUND', (0, 1), (-1, -2), colors.white),
        ('TEXTCOLOR', (0, 1), (-1, -2), colors.HexColor('#1f2937')),
        ('ALIGN', (0, 1), (0, -2), 'CENTER'),
        ('ALIGN', (1, 1), (1, -2), 'CENTER'),
        ('ALIGN', (3, 1), (-1, -2), 'RIGHT'),
        ('FONTNAME', (0, 1), (-1, -2), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -2), 8),
        ('GRID', (0, 0), (-1, -2), 0.5, colors.HexColor('#e5e7eb')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('ROWBACKGROUNDS', (0, 1), (-1, -2), [colors.white, colors.HexColor('#f9fafb')]),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#f3f4f6')),
        ('TEXTCOLOR', (0, -1), (-1, -1), colors.HexColor('#1f2937')),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, -1), (-1, -1), 9),
        ('LINEABOVE', (0, -1), (-1, -1), 2, colors.HexColor('#3b82f6')),
    ]))
    
    elements.append(table)
    doc.build(elements)
    buffer.seek(0)
    return buffer


def enviar_email_con_pdf_venta_productos(destinatarios, asunto, mensaje, pdf_buffer, filename):
    """Enviar email con PDF adjunto"""
    try:
        msg = MIMEMultipart()
        msg['From'] = f"{EMAIL_CONFIG['from_name']} <{EMAIL_CONFIG['from_email']}>"
        msg['To'] = ', '.join(destinatarios)
        msg['Subject'] = asunto

        body = f"""
        <html>
            <body>
                <h2>Reporte de Venta de Productos</h2>
                <p>{mensaje}</p>
                <p>Adjunto encontrarás el reporte en formato PDF.</p>
                <br>
                <p style="color: #666; font-size: 12px;">
                    Este es un correo automático, por favor no responder.
                </p>
            </body>
        </html>
        """
        msg.attach(MIMEText(body, 'html'))

        pdf_buffer.seek(0)
        pdf_attachment = MIMEApplication(pdf_buffer.read(), _subtype='pdf')
        pdf_attachment.add_header('Content-Disposition', 'attachment', filename=filename)
        msg.attach(pdf_attachment)

        server = smtplib.SMTP(EMAIL_CONFIG['smtp_host'], EMAIL_CONFIG['smtp_port'], timeout=30)
        server.starttls()
        server.login(EMAIL_CONFIG['smtp_user'], EMAIL_CONFIG['smtp_password'])
        server.send_message(msg)
        server.quit()

        return True
    except Exception as e:
        print(f"❌ Error al enviar email: {e}")
        return False


@router.post("/enviar-email")
async def enviar_reporte_venta_productos_email(
    request: EnviarEmailVentaProductosRequest,
    background_tasks: BackgroundTasks,
    db: DbSession,
    current_user: CurrentUser
):
    try:
        # Obtener datos
        if request.arqueo:
            fecha_inicio = None
            fecha_fin = None
        elif request.fecha_inicio and request.fecha_fin:
            fecha_inicio = request.fecha_inicio
            fecha_fin = request.fecha_fin
        else:
            fecha_fin = date.today() + timedelta(days=1)
            fecha_inicio = fecha_fin - timedelta(days=30)
        
        resultados = get_reporte_query(db, fecha_inicio, fecha_fin, request.arqueo, request.producto_id)
        
        # Generar PDF
        buffer = generar_pdf_venta_productos(
            resultados, 
            fecha_inicio, 
            fecha_fin, 
            request.arqueo, 
            request.producto_id
        )
        
        # Preparar nombre de archivo y asunto
        if request.arqueo:
            filename = f"venta_productos_arqueo_{request.arqueo}.pdf"
            asunto = f"Venta de Productos - Arqueo {request.arqueo}"
        else:
            filename = f"venta_productos_{fecha_inicio or 'inicio'}_a_{fecha_fin or 'hoy'}.pdf"
            asunto = f"Venta de Productos - {fecha_inicio or 'inicio'} a {fecha_fin or 'hoy'}"
        
        # Enviar email en background
        background_tasks.add_task(
            enviar_email_con_pdf_venta_productos,
            request.destinatarios,
            asunto,
            request.mensaje,
            buffer,
            filename
        )
        
        return {"success": True, "message": "Email enviado correctamente"}
        
    except Exception as e:
        print(f"❌ Error al enviar email: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/programar")
async def programar_reporte_venta_productos(
    request: ProgramarReporteVentaProductosRequest,
    db: DbSession,
    current_user: CurrentUser
):
    try:
        # Parsear hora
        hora_parts = request.hora.split(':')
        hour = int(hora_parts[0])
        minute = int(hora_parts[1]) if len(hora_parts) > 1 else 0
        
        # Configurar trigger según frecuencia
        if request.frecuencia == "diario":
            trigger = CronTrigger(hour=hour, minute=minute)
        elif request.frecuencia == "semanal":
            trigger = CronTrigger(day_of_week='mon', hour=hour, minute=minute)
        elif request.frecuencia == "quincenal":
            trigger = CronTrigger(day='1,15', hour=hour, minute=minute)
        elif request.frecuencia == "mensual":
            trigger = CronTrigger(day='1', hour=hour, minute=minute)
        else:
            raise HTTPException(status_code=400, detail="Frecuencia no válida")
        
        # Generar job_id único
        timestamp = int(datetime.now().timestamp())
        job_id = f"reporte_{current_user.id}_venta_productos_{request.frecuencia}_{timestamp}"
        
        # Función que se ejecutará
        def enviar_reporte_programado():
            from config.database import SessionLocal
            
            db_local = SessionLocal()
            
            try:
                hoy = date.today()
                if request.frecuencia == "diario":
                    fecha_inicio = hoy
                    fecha_fin = hoy
                elif request.frecuencia == "semanal":
                    fecha_inicio = hoy - timedelta(days=7)
                    fecha_fin = hoy
                elif request.frecuencia == "quincenal":
                    fecha_inicio = hoy - timedelta(days=15)
                    fecha_fin = hoy
                else:  # mensual
                    fecha_inicio = hoy - timedelta(days=30)
                    fecha_fin = hoy
                
                resultados = get_reporte_query(
                    db_local, 
                    fecha_inicio, 
                    fecha_fin, 
                    request.arqueo, 
                    request.producto_id
                )
                
                buffer = generar_pdf_venta_productos(
                    resultados, 
                    fecha_inicio, 
                    fecha_fin, 
                    request.arqueo, 
                    request.producto_id
                )
                
                asunto = f"Reporte Automático - Venta Productos - {fecha_inicio} a {fecha_fin}"
                
                enviar_email_con_pdf_venta_productos(
                    request.emails,
                    asunto,
                    "Reporte generado automáticamente",
                    buffer,
                    f"venta_productos_{fecha_inicio}.pdf"
                )
                
            except Exception as e:
                print(f"❌ Error en envío programado: {e}")
            finally:
                db_local.close()
        
        # Registrar en scheduler
        scheduler.add_job(
            enviar_reporte_programado,
            trigger=trigger,
            id=job_id,
            replace_existing=True
        )
        
        if not scheduler.running:
            scheduler.start()
        
        return {
            "success": True,
            "message": f"Reporte programado para ejecutarse {request.frecuencia} a las {request.hora}",
            "job_id": job_id
        }
        
    except Exception as e:
        print(f"❌ Error al programar reporte: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))