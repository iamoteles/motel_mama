from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from datetime import date, timedelta, datetime
from pydantic import BaseModel, EmailStr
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

router = APIRouter(prefix="/reportes/entradas-habitaciones", tags=["Reporte Entradas Habitaciones"])

DbSession = Annotated[Session, Depends(get_db)]

def get_current_user(token: TokenDep, db: DbSession):
    from services.auth import AuthService
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

EMAIL_CONFIG = {
    "smtp_host": "smtp.gmail.com",
    "smtp_port": 587,
    "smtp_user": "atencioa@gmail.com",
    "smtp_password": "nlxvagvhctfnxdxr",
    "from_email": "atencioa@gmail.com",
    "from_name": "Sistema de Reportes"
}

try:
    from routes.reportes_programados import scheduler
except ImportError:
    from apscheduler.schedulers.asyncio import AsyncIOScheduler
    scheduler = AsyncIOScheduler()


class EnviarEmailRequest(BaseModel):
    destinatarios: List[EmailStr]
    mensaje: str = ""
    fecha_inicio: Optional[date] = None
    fecha_fin: Optional[date] = None
    arqueos: Optional[str] = None  # Separados por coma: "1,2,3"


class ProgramarReporteRequest(BaseModel):
    frecuencia: str
    emails: List[EmailStr]
    hora: str
    arqueos: Optional[str] = None


def get_reporte_query(db: Session, fecha_inicio=None, fecha_fin=None, arqueos=None):
    """
    Obtener entradas por habitación agrupadas.
    Soporta múltiples arqueos separados por coma.
    """
    from models.venta import VentaDB
    from models.habitacion import HabitacionDB
    
    query = db.query(
        VentaDB.id_habitacion,
        HabitacionDB.nombre.label('nombre_habitacion'),
        func.count(VentaDB.id).label('total_entradas'),
        func.sum(VentaDB.hourly_rate).label('total_hourly_rate')
    ).join(
        HabitacionDB, VentaDB.id_habitacion == HabitacionDB.id
    )
    
    # Filtro por arqueos (pueden ser múltiples separados por coma)
    if arqueos:
        lista_arqueos = [int(a.strip()) for a in arqueos.split(',') if a.strip()]
        if len(lista_arqueos) == 1:
            query = query.filter(VentaDB.arqueo == lista_arqueos[0])
        else:
            query = query.filter(VentaDB.arqueo.in_(lista_arqueos))
    elif fecha_inicio and fecha_fin:
        fecha_fin_ajustada = fecha_fin + timedelta(days=1)
        query = query.filter(
            and_(
                VentaDB.created_at >= fecha_inicio,
                VentaDB.created_at < fecha_fin_ajustada
            )
        )
    
    query = query.group_by(
        VentaDB.id_habitacion,
        HabitacionDB.nombre
    ).order_by(
        VentaDB.id_habitacion
    )
    
    resultados = query.all()
    
    # Calcular totales generales
    total_habitaciones_general = sum(r.total_entradas for r in resultados)
    total_hourly_rate_general = sum(float(r.total_hourly_rate or 0) for r in resultados)
    
    data = []
    for r in resultados:
        data.append({
            "id_habitacion": r.id_habitacion,
            "nombre_habitacion": r.nombre_habitacion,
            "total_entradas": int(r.total_entradas),
            "total_hourly_rate": float(r.total_hourly_rate or 0)
        })
    
    return {
        "detalle": data,
        "totales": {
            "total_habitaciones_general": total_habitaciones_general,
            "total_hourly_rate_general": total_hourly_rate_general
        }
    }


@router.get("/reporte")
def get_reporte_entradas_habitaciones(
    fecha_inicio: Optional[date] = Query(None),
    fecha_fin: Optional[date] = Query(None),
    arqueos: Optional[str] = Query(None, description="Números de arqueo separados por coma: 1,2,3"),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Reporte de entradas por habitaciones.
    Filtros: fechas O arqueos (separados por coma)
    """
    try:
        # Validación: si hay arqueos, ignorar fechas
        if arqueos:
            fecha_inicio = None
            fecha_fin = None
        elif not fecha_inicio or not fecha_fin:
            # Default: últimos 30 días
            fecha_fin = date.today() + timedelta(days=1)
            fecha_inicio = fecha_fin - timedelta(days=30)
        
        resultado = get_reporte_query(db, fecha_inicio, fecha_fin, arqueos)
        
        return {
            "success": True,
            "total_habitaciones": len(resultado["detalle"]),
            "filtros": {
                "fecha_inicio": fecha_inicio.isoformat() if fecha_inicio else None,
                "fecha_fin": fecha_fin.isoformat() if fecha_fin else None,
                "arqueos": arqueos
            },
            "totales_generales": resultado["totales"],
            "data": resultado["detalle"]
        }
        
    except Exception as e:
        print(f"❌ Error obteniendo reporte de entradas: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/exportar")
def exportar_reporte(
    formato: str = Query("excel", regex="^(csv|excel|pdf)$"),
    fecha_inicio: Optional[date] = Query(None),
    fecha_fin: Optional[date] = Query(None),
    arqueos: Optional[str] = Query(None),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Exportar reporte de entradas por habitaciones"""
    try:
        if arqueos:
            fecha_inicio = None
            fecha_fin = None
        elif not fecha_inicio or not fecha_fin:
            fecha_fin = date.today() + timedelta(days=1)
            fecha_inicio = fecha_fin - timedelta(days=30)
        
        resultado = get_reporte_query(db, fecha_inicio, fecha_fin, arqueos)
        datos = resultado["detalle"]
        totales = resultado["totales"]
        
        # Nombre archivo
        if arqueos:
            filename_base = f"entradas_habitaciones_arqueos_{arqueos.replace(',', '_')}_{date.today().strftime('%Y%m%d')}"
        else:
            filename_base = f"entradas_habitaciones_{date.today().strftime('%Y%m%d')}"
        
        # CSV
        if formato == "csv":
            output = StringIO()
            output.write("ID Habitación,Nombre Habitación,Total Entradas,Total Hourly Rate\n")
            for r in datos:
                output.write(f"{r['id_habitacion']},{r['nombre_habitacion']},{r['total_entradas']},{r['total_hourly_rate']:.2f}\n")
            output.write(f",TOTALES,{totales['total_habitaciones_general']},{totales['total_hourly_rate_general']:.2f}\n")
            output.seek(0)
            return StreamingResponse(
                iter([output.getvalue()]),
                media_type="text/csv",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.csv"}
            )
        
        # EXCEL
        elif formato == "excel":
            df = pd.DataFrame([{
                "ID Habitación": r['id_habitacion'],
                "Nombre Habitación": r['nombre_habitacion'],
                "Total Entradas": r['total_entradas'],
                "Total Hourly Rate": r['total_hourly_rate']
            } for r in datos])
            
            # Agregar fila de totales
            totales_df = pd.DataFrame([{
                "ID Habitación": "",
                "Nombre Habitación": "TOTALES",
                "Total Entradas": totales['total_habitaciones_general'],
                "Total Hourly Rate": totales['total_hourly_rate_general']
            }])
            df = pd.concat([df, totales_df], ignore_index=True)
            
            buffer = BytesIO()
            with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
                df.to_excel(writer, index=False, sheet_name="Entradas Habitaciones")
            buffer.seek(0)
            return StreamingResponse(
                buffer,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.xlsx"}
            )
        
        # PDF
        elif formato == "pdf":
            buffer = generar_pdf(datos, totales, fecha_inicio, fecha_fin, arqueos)
            return StreamingResponse(
                buffer,
                media_type="application/pdf",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.pdf"}
            )
            
    except Exception as e:
        print(f"❌ Error exportando: {e}")
        raise HTTPException(status_code=500, detail=str(e))


def generar_pdf(datos, totales, fecha_inicio, fecha_fin, arqueos):
    """Generar PDF del reporte"""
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
    
    elements.append(Paragraph("Reporte de Entradas por Habitaciones", title_style))
    elements.append(Spacer(1, 0.2*inch))
    
    # Info filtros
    info_style = styles['Normal']
    if arqueos:
        elements.append(Paragraph(f"<b>Arqueos:</b> {arqueos}", info_style))
    elif fecha_inicio and fecha_fin:
        elements.append(Paragraph(f"<b>Período:</b> {fecha_inicio} a {fecha_fin}", info_style))
    
    elements.append(Paragraph(f"<b>Fecha generación:</b> {datetime.now().strftime('%d/%m/%Y %H:%M')}", info_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Tabla
    data = [['#', 'ID Habitación', 'Nombre Habitación', 'Total Entradas', 'Total Hourly Rate']]
    
    for idx, r in enumerate(datos, 1):
        data.append([
            str(idx),
            str(r['id_habitacion']),
            r['nombre_habitacion'],
            str(r['total_entradas']),
            f"${r['total_hourly_rate']:,.0f}"
        ])
    
    # Fila totales
    data.append(['', '', 'TOTALES', str(totales['total_habitaciones_general']), f"${totales['total_hourly_rate_general']:,.0f}"])
    
    table = Table(data, colWidths=[0.5*inch, 1.2*inch, 3*inch, 1.5*inch, 1.8*inch])
    
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3b82f6')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
        ('TOPPADDING', (0, 0), (-1, 0), 10),
        ('BACKGROUND', (0, 1), (-1, -2), colors.white),
        ('TEXTCOLOR', (0, 1), (-1, -2), colors.HexColor('#1f2937')),
        ('ALIGN', (0, 1), (0, -2), 'CENTER'),
        ('ALIGN', (1, 1), (1, -2), 'CENTER'),
        ('ALIGN', (3, 1), (-1, -2), 'RIGHT'),
        ('FONTNAME', (0, 1), (-1, -2), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -2), 9),
        ('GRID', (0, 0), (-1, -2), 0.5, colors.HexColor('#e5e7eb')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('ROWBACKGROUNDS', (0, 1), (-1, -2), [colors.white, colors.HexColor('#f9fafb')]),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#f3f4f6')),
        ('TEXTCOLOR', (0, -1), (-1, -1), colors.HexColor('#1f2937')),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, -1), (-1, -1), 10),
        ('LINEABOVE', (0, -1), (-1, -1), 2, colors.HexColor('#3b82f6')),
    ]))
    
    elements.append(table)
    doc.build(elements)
    buffer.seek(0)
    return buffer


def enviar_email_con_pdf(destinatarios, asunto, mensaje, pdf_buffer, filename):
    """Enviar email con PDF adjunto"""
    try:
        msg = MIMEMultipart()
        msg['From'] = f"{EMAIL_CONFIG['from_name']} <{EMAIL_CONFIG['from_email']}>"
        msg['To'] = ', '.join(destinatarios)
        msg['Subject'] = asunto

        body = f"""
        <html>
            <body>
                <h2>Reporte de Entradas por Habitaciones</h2>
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
async def enviar_reporte_email(
    request: EnviarEmailRequest,
    background_tasks: BackgroundTasks,
    db: DbSession,
    current_user: CurrentUser
):
    try:
        if request.arqueos:
            fecha_inicio = None
            fecha_fin = None
        elif request.fecha_inicio and request.fecha_fin:
            fecha_inicio = request.fecha_inicio
            fecha_fin = request.fecha_fin
        else:
            fecha_fin = date.today() + timedelta(days=1)
            fecha_inicio = fecha_fin - timedelta(days=30)
        
        resultado = get_reporte_query(db, fecha_inicio, fecha_fin, request.arqueos)
        
        buffer = generar_pdf(resultado["detalle"], resultado["totales"], fecha_inicio, fecha_fin, request.arqueos)
        
        if request.arqueos:
            filename = f"entradas_habitaciones_arqueos_{request.arqueos.replace(',', '_')}.pdf"
            asunto = f"Entradas por Habitaciones - Arqueos {request.arqueos}"
        else:
            filename = f"entradas_habitaciones_{fecha_inicio or 'inicio'}_a_{fecha_fin or 'hoy'}.pdf"
            asunto = f"Entradas por Habitaciones - {fecha_inicio or 'inicio'} a {fecha_fin or 'hoy'}"
        
        background_tasks.add_task(
            enviar_email_con_pdf,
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
async def programar_reporte(
    request: ProgramarReporteRequest,
    db: DbSession,
    current_user: CurrentUser
):
    try:
        hora_parts = request.hora.split(':')
        hour = int(hora_parts[0])
        minute = int(hora_parts[1]) if len(hora_parts) > 1 else 0
        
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
        
        timestamp = int(datetime.now().timestamp())
        job_id = f"reporte_{current_user.id}_entradas_hab_{request.frecuencia}_{timestamp}"
        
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
                else:
                    fecha_inicio = hoy - timedelta(days=30)
                    fecha_fin = hoy
                
                resultado = get_reporte_query(db_local, fecha_inicio, fecha_fin, request.arqueos)
                
                buffer = generar_pdf(resultado["detalle"], resultado["totales"], fecha_inicio, fecha_fin, request.arqueos)
                
                asunto = f"Reporte Automático - Entradas Habitaciones - {fecha_inicio} a {fecha_fin}"
                
                enviar_email_con_pdf(
                    request.emails,
                    asunto,
                    "Reporte generado automáticamente",
                    buffer,
                    f"entradas_habitaciones_{fecha_inicio}.pdf"
                )
                
            except Exception as e:
                print(f"❌ Error en envío programado: {e}")
            finally:
                db_local.close()
        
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
        raise HTTPException(status_code=500, detail=str(e))