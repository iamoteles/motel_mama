from typing import Annotated, List, Optional, Literal
from fastapi import APIRouter, Depends, Query, BackgroundTasks, HTTPException
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.gastos_otros import GastosOtrosService
from services.auth import AuthService
from schemas.gastos_otros import GastosOtrosCreate, GastosOtrosResponse
from schemas.usuario import UsuarioResponse
from datetime import date, datetime, timedelta
from io import BytesIO, StringIO
from fastapi.responses import StreamingResponse
import pandas as pd
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.enums import TA_CENTER
from pydantic import BaseModel, EmailStr
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from services.reporte_programado import ReporteProgramadoService
from schemas.reporte_programado import ReporteProgramadoCreate
import json


DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/gastos-otros", tags=["Gastos Otros"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

# Configuración de email (ajusta según tu servidor SMTP)
EMAIL_CONFIG = {
    "smtp_host": "smtp.gmail.com",
    "smtp_port": 587,
    "smtp_user": "iamoteles@gmail.com",
    "smtp_password": "hqteusodnokxqzep",
    "from_email": "iamoteles@gmail.com",
    "from_name": "Motel mama - Sistema de Reportes"
}

# Importar scheduler desde reportes_programados
from routes.reportes_programados import scheduler

# Schemas para las peticiones
class EnviarEmailRequest(BaseModel):
    destinatarios: List[EmailStr]
    mensaje: str = ""
    fecha_desde: Optional[date] = None
    fecha_hasta: Optional[date] = None
    id_tipo_gasto: Optional[int] = None

class ProgramarReporteRequest(BaseModel):
    frecuencia: str
    emails: List[EmailStr]
    hora: str
    id_tipo_gasto: Optional[int] = None

# Función auxiliar para generar PDF
def generar_pdf_reporte(items, fecha_desde, fecha_hasta):
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.5*inch, bottomMargin=0.5*inch)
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
    
    elements.append(Paragraph("Reporte de Gastos Varios", title_style))
    elements.append(Spacer(1, 0.2*inch))
    
    info_style = styles['Normal']
    if fecha_desde and fecha_hasta:
        elements.append(Paragraph(f"<b>Período:</b> {fecha_desde} a {fecha_hasta}", info_style))
    elements.append(Paragraph(f"<b>Fecha de generación:</b> {datetime.now().strftime('%d/%m/%Y %H:%M')}", info_style))
    elements.append(Spacer(1, 0.3*inch))
    
    data = [['#', 'Tipo', 'Descripción', 'Monto', 'Crédito', 'Fecha']]
    total_monto = 0
    total_credito = 0
    
    for idx, gasto in enumerate(items, 1):
        descripcion = gasto.descripcion if gasto.descripcion else '-'
        if len(descripcion) > 35:
            descripcion = descripcion[:35] + '...'
        
        data.append([
            str(idx),
            gasto.nombre_tipo_gasto or '-',
            descripcion,
            f"${float(gasto.monto):,.2f}",
            f"${float(gasto.credito):,.2f}",
            gasto.fecha_creacion.strftime('%d/%m/%Y')
        ])
        total_monto += float(gasto.monto)
        total_credito += float(gasto.credito)
    
    data.append(['', '', 'TOTALES:', f"${total_monto:,.2f}", f"${total_credito:,.2f}", ''])
    
    table = Table(data, colWidths=[0.4*inch, 1.2*inch, 2.3*inch, 1*inch, 1*inch, 0.9*inch])
    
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
        ('ALIGN', (3, 1), (4, -2), 'RIGHT'),
        ('FONTNAME', (0, 1), (-1, -2), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -2), 8),
        ('GRID', (0, 0), (-1, -2), 0.5, colors.HexColor('#e5e7eb')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('ROWBACKGROUNDS', (0, 1), (-1, -2), [colors.white, colors.HexColor('#f9fafb')]),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 1), (-1, -2), 6),
        ('BOTTOMPADDING', (0, 1), (-1, -2), 6),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#f3f4f6')),
        ('TEXTCOLOR', (0, -1), (-1, -1), colors.HexColor('#1f2937')),
        ('ALIGN', (2, -1), (2, -1), 'RIGHT'),
        ('ALIGN', (3, -1), (4, -1), 'RIGHT'),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, -1), (-1, -1), 9),
        ('LINEABOVE', (0, -1), (-1, -1), 2, colors.HexColor('#3b82f6')),
        ('TOPPADDING', (0, -1), (-1, -1), 8),
        ('BOTTOMPADDING', (0, -1), (-1, -1), 8),
    ]))
    
    elements.append(table)
    
    elements.append(Spacer(1, 0.3*inch))
    summary_style = ParagraphStyle(
        'Summary',
        parent=styles['Normal'],
        fontSize=9,
        textColor=colors.HexColor('#6b7280')
    )
    elements.append(Paragraph(f"<b>Total de registros:</b> {len(items)}", summary_style))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer

# Función para enviar email con PDF adjunto (ahora con smtplib estándar)
def enviar_email_con_pdf(destinatarios, asunto, mensaje, pdf_buffer, filename):
    try:
        msg = MIMEMultipart()
        msg['From'] = f"{EMAIL_CONFIG['from_name']} <{EMAIL_CONFIG['from_email']}>"
        msg['To'] = ', '.join(destinatarios)
        msg['Subject'] = asunto

        body = f"""
        <html>
            <body>
                <h2>Reporte de Gastos Varios</h2>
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

        # Usar smtplib estándar
        server = smtplib.SMTP(EMAIL_CONFIG['smtp_host'], EMAIL_CONFIG['smtp_port'], timeout=30)
        server.starttls()
        server.login(EMAIL_CONFIG['smtp_user'], EMAIL_CONFIG['smtp_password'])
        server.send_message(msg)
        server.quit()

        return True
    except Exception as e:
        print(f"Error al enviar email: {e}")
        return False

@router.post("", response_model=GastosOtrosResponse, status_code=201)
def crear(gasto: GastosOtrosCreate, db: DbSession, current_user: CurrentUser):
    return GastosOtrosService(db).create(gasto)

@router.get("", response_model=List[GastosOtrosResponse])
def listar(
    db: DbSession,
    current_user: CurrentUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1),
    arqueo: int | None = Query(None)
):
    svc = GastosOtrosService(db)
    return svc.get_by_arqueo(arqueo) if arqueo else svc.get_all(skip, limit)

@router.get("/filtro", response_model=dict)
def filtrar_gastos_otros(
    db: DbSession,
    current_user: CurrentUser,
    fecha_desde: Optional[date] = Query(None),
    fecha_hasta: Optional[date] = Query(None),
    id_tipo_gasto: Optional[int] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1),
):
    svc = GastosOtrosService(db)
    items, total = svc.filtrar_gastos(fecha_desde, fecha_hasta, id_tipo_gasto, skip, limit)
    return {"items": items, "total": total}

@router.get("/exportar")
def exportar_gastos(
    db: DbSession,
    current_user: CurrentUser,
    formato: Literal["csv", "excel", "pdf"] = Query(...),
    fecha_desde: Optional[date] = Query(None),
    fecha_hasta: Optional[date] = Query(None),
    id_tipo_gasto: Optional[int] = Query(None),
):
    svc = GastosOtrosService(db)
    items, _ = svc.filtrar_gastos(fecha_desde, fecha_hasta, id_tipo_gasto, skip=0, limit=50_000)

    filename_base = f"gastos_{fecha_desde or 'inicio'}_a_{fecha_hasta or 'hoy'}"

    if formato == "csv":
        df = pd.DataFrame([{
            "ID": g.id,
            "Tipo de Gasto": g.nombre_tipo_gasto,
            "Monto": g.monto,
            "Crédito": g.credito,
            "Descripción": g.descripcion,
            "Arqueo": g.arqueo,
            "Fecha": g.fecha_creacion.date(),
        } for g in items])
        
        buffer = StringIO()
        df.to_csv(buffer, index=False)
        buffer.seek(0)
        return StreamingResponse(
            iter([buffer.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename={filename_base}.csv"}
        )

    elif formato == "excel":
        df = pd.DataFrame([{
            "ID": g.id,
            "Tipo de Gasto": g.nombre_tipo_gasto,
            "Monto": g.monto,
            "Crédito": g.credito,
            "Descripción": g.descripcion,
            "Arqueo": g.arqueo,
            "Fecha": g.fecha_creacion.date(),
        } for g in items])
        
        buffer = BytesIO()
        with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Gastos")
        buffer.seek(0)
        return StreamingResponse(
            buffer,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename={filename_base}.xlsx"}
        )

    elif formato == "pdf":
        buffer = generar_pdf_reporte(items, fecha_desde, fecha_hasta)
        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename_base}.pdf"}
        )

@router.post("/enviar-email")
async def enviar_reporte_email(
    request: EnviarEmailRequest,
    background_tasks: BackgroundTasks,
    db: DbSession,
    current_user: CurrentUser
):
    try:
        svc = GastosOtrosService(db)
        items, _ = svc.filtrar_gastos(
            request.fecha_desde,
            request.fecha_hasta,
            request.id_tipo_gasto,
            skip=0,
            limit=50_000
        )

        buffer = generar_pdf_reporte(items, request.fecha_desde, request.fecha_hasta)
        
        filename = f"gastos_varios_{request.fecha_desde or 'inicio'}_a_{request.fecha_hasta or 'hoy'}.pdf"
        asunto = f"Reporte de Gastos Varios - {request.fecha_desde or 'inicio'} a {request.fecha_hasta or 'hoy'}"
        
        # Ahora enviar_email_con_pdf es síncrona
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
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/programar-reporte")
async def programar_reporte_automatico(
    request: ProgramarReporteRequest,
    db: DbSession,
    current_user: CurrentUser
):
    print("=" * 60)
    print("🔵 INICIANDO PROGRAMACIÓN DE REPORTE")
    print(f"Usuario ID: {current_user.id}")
    print(f"Frecuencia: {request.frecuencia}")
    print(f"Emails: {request.emails}")
    print(f"Hora: {request.hora}")
    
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
        job_id = f"reporte_{current_user.id}_gastos_varios_{request.frecuencia}_{timestamp}"
        print(f"Job ID generado: {job_id}")
        
        # Función que se ejecutará
        def enviar_reporte_programado():
            from config.database import SessionLocal
            db_local = SessionLocal()
            
            try:
                hoy = date.today()
                if request.frecuencia == "diario":
                    fecha_desde = hoy
                    fecha_hasta = hoy
                elif request.frecuencia == "semanal":
                    fecha_desde = hoy - timedelta(days=7)
                    fecha_hasta = hoy
                elif request.frecuencia == "quincenal":
                    fecha_desde = hoy - timedelta(days=15)
                    fecha_hasta = hoy
                else:  # mensual
                    fecha_desde = hoy - timedelta(days=30)
                    fecha_hasta = hoy
                
                svc = GastosOtrosService(db_local)
                items, _ = svc.filtrar_gastos(
                    fecha_desde, fecha_hasta,
                    request.id_tipo_gasto, 0, 50_000
                )
                
                buffer = generar_pdf_reporte(items, fecha_desde, fecha_hasta)
                
                enviar_email_con_pdf(
                    request.emails,
                    f"Reporte Automático - {fecha_desde} a {fecha_hasta}",
                    "Reporte generado automáticamente",
                    buffer,
                    f"reporte_{fecha_desde}.pdf"
                )
                
                # Actualizar última ejecución
                try:
                    reporte_service = ReporteProgramadoService(db_local)
                    reporte_service.update_ultima_ejecucion(job_id)
                except Exception as e:
                    print(f"Error al actualizar última ejecución: {e}")
                
            except Exception as e:
                print(f"Error en envío programado: {e}")
            finally:
                db_local.close()
        
        # PASO 1: Guardar en BD
        print("🟡 Guardando en BD...")
        reporte_service = ReporteProgramadoService(db)
        
        configuracion = {}
        if request.id_tipo_gasto:
            configuracion['id_tipo_gasto'] = request.id_tipo_gasto
        
        reporte_data = ReporteProgramadoCreate(
            tipo_reporte='gastos_varios',
            frecuencia=request.frecuencia,
            hora=request.hora,
            emails=request.emails,
            configuracion=configuracion if configuracion else None
        )
        
        reporte_db = reporte_service.create(reporte_data, current_user.id, job_id)
        print(f"✅ Guardado en BD con ID: {reporte_db.id}")
        
        # PASO 2: Registrar en scheduler
        print("🟡 Registrando en scheduler...")
        scheduler.add_job(
            enviar_reporte_programado,
            trigger=trigger,
            id=job_id,
            replace_existing=True
        )
        
        if not scheduler.running:
            scheduler.start()
        
        print("✅ Registrado en scheduler")
        
        # PASO 3: Actualizar próxima ejecución
        job = scheduler.get_job(job_id)
        if job and job.next_run_time:
            reporte_service.update_proxima_ejecucion(job_id, job.next_run_time)
            print(f"✅ Próxima ejecución: {job.next_run_time}")
        
        print("=" * 60)
        
        return {
            "success": True,
            "message": f"Reporte programado para ejecutarse {request.frecuencia} a las {request.hora}",
            "job_id": job_id,
            "id": reporte_db.id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ ERROR: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{id}", status_code=204)
def eliminar(id: int, db: DbSession, current_user: CurrentUser):
    GastosOtrosService(db).delete(id)