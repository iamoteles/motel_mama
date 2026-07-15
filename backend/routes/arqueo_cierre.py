from typing import Annotated, List, Optional, Literal
from fastapi import APIRouter, Depends, Query, BackgroundTasks, HTTPException
from sqlalchemy.orm import Session
from datetime import date, datetime, timedelta
from config.database import get_db
from config.security import TokenDep
from services.arqueo_cierre import ArqueoCierreService
from services.auth import AuthService
from schemas.arqueo_cierre import (
    ArqueoCierreCreate, 
    ArqueoCierreUpdate, 
    ArqueoCierreResponse,
    ArqueoCierreResumen
)
from schemas.usuario import UsuarioResponse
from io import BytesIO, StringIO
from fastapi.responses import StreamingResponse
import pandas as pd
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.enums import TA_CENTER
from pydantic import BaseModel, EmailStr
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication
from apscheduler.triggers.cron import CronTrigger
from services.reporte_programado import ReporteProgramadoService
from schemas.reporte_programado import ReporteProgramadoCreate
from config.sse_manager import sse_manager

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/arqueo-cierre", tags=["Arqueo de Cierre"])

# Modelo para el request de cierre
class CierreArqueoNotificacion(BaseModel):
    arqueo_anterior: int
    arqueo_nuevo: int
    tipo: str = "CIERRE_ARQUEO"
    usuario_id: int = None  # Opcional: ID del usuario que cerró

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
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

# Importar scheduler desde reportes_programados
from routes.reportes_programados import scheduler

# Schemas para las peticiones
class EnviarEmailRequest(BaseModel):
    destinatarios: List[EmailStr]
    mensaje: str = ""
    fecha_desde: Optional[date] = None
    fecha_hasta: Optional[date] = None

class ProgramarReporteRequest(BaseModel):
    frecuencia: str
    emails: List[EmailStr]
    hora: str

# Función auxiliar para generar PDF
def generar_pdf_reporte(items, fecha_desde, fecha_hasta):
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
    
    elements.append(Paragraph("Reporte de Arqueos de Caja", title_style))
    elements.append(Spacer(1, 0.2*inch))
    
    info_style = styles['Normal']
    if fecha_desde and fecha_hasta:
        elements.append(Paragraph(f"<b>Período:</b> {fecha_desde} a {fecha_hasta}", info_style))
    elements.append(Paragraph(f"<b>Fecha de generación:</b> {datetime.now().strftime('%d/%m/%Y %H:%M')}", info_style))
    elements.append(Spacer(1, 0.3*inch))
    
    data = [['Nº', 'Fecha', 'Apertura', 'Ventas', 'Patio', 'Gastos', 'Créditos', 'Sub Total', 'Débito', 'Estado']]
    
    total_apertura = 0
    total_ventas = 0
    total_patio = 0
    total_gastos = 0
    total_creditos = 0
    total_subtotal = 0
    total_debito = 0
    
    for arqueo in items:
        apertura = float(arqueo.ingreso_caja or 0)
        ventas = float(arqueo.ventas or 0)
        patio = float(arqueo.patio or 0)
        gastos = float(arqueo.egreso_total or 0)
        creditos = float(arqueo.creditos or 0)
        subtotal = float(arqueo.sub_total or 0)
        debito = float(arqueo.cuadre_manual or 0)
        estado = "✗" if arqueo.descuadre == 1 else "✓"
        
        data.append([
            str(arqueo.arqueo),
            arqueo.fecha_creacion.strftime('%d/%m/%Y'),
            f"${apertura:,.2f}",
            f"${ventas:,.2f}",
            f"${patio:,.2f}",
            f"${gastos:,.2f}",
            f"${creditos:,.2f}",
            f"${subtotal:,.2f}",
            f"${debito:,.2f}",
            estado
        ])
        
        total_apertura += apertura
        total_ventas += ventas
        total_patio += patio
        total_gastos += gastos
        total_creditos += creditos
        total_subtotal += subtotal
        total_debito += debito
    
    data.append([
        'TOTALES:',
        '',
        f"${total_apertura:,.2f}",
        f"${total_ventas:,.2f}",
        f"${total_patio:,.2f}",
        f"${total_gastos:,.2f}",
        f"${total_creditos:,.2f}",
        f"${total_subtotal:,.2f}",
        f"${total_debito:,.2f}",
        ''
    ])
    
    table = Table(data, colWidths=[0.6*inch, 0.9*inch, 0.9*inch, 0.9*inch, 0.8*inch, 0.9*inch, 0.9*inch, 1*inch, 0.9*inch, 0.6*inch])
    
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
        ('ALIGN', (0, 1), (1, -2), 'CENTER'),
        ('ALIGN', (2, 1), (-2, -2), 'RIGHT'),
        ('ALIGN', (-1, 1), (-1, -2), 'CENTER'),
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
        ('ALIGN', (0, -1), (0, -1), 'RIGHT'),
        ('ALIGN', (2, -1), (-2, -1), 'RIGHT'),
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
    elements.append(Paragraph(f"<b>Total de arqueos:</b> {len(items)}", summary_style))
    
    descuadres = sum(1 for item in items if item.descuadre == 1)
    elements.append(Paragraph(f"<b>Arqueos con descuadre:</b> {descuadres}", summary_style))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer

# Función para enviar email con PDF adjunto
def enviar_email_con_pdf(destinatarios, asunto, mensaje, pdf_buffer, filename):
    try:
        msg = MIMEMultipart()
        msg['From'] = f"{EMAIL_CONFIG['from_name']} <{EMAIL_CONFIG['from_email']}>"
        msg['To'] = ', '.join(destinatarios)
        msg['Subject'] = asunto

        body = f"""
        <html>
            <body>
                <h2>Reporte de Arqueos de Caja</h2>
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
        print(f"Error al enviar email: {e}")
        return False

@router.post("", response_model=ArqueoCierreResponse, status_code=201)
def crear_arqueo(arqueo: ArqueoCierreCreate, db: DbSession, current_user: CurrentUser):
    """
    Crear un nuevo arqueo de cierre
    
    Los campos venta_total, egreso_total y sub_total se calculan automáticamente
    """
    service = ArqueoCierreService(db)
    return service.create(arqueo)

@router.get("", response_model=list[ArqueoCierreResponse], operation_id="get_arqueo_cierre")
def listar_arqueos(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Listar todos los arqueos de cierre con paginación"""
    service = ArqueoCierreService(db)
    return service.get_all(skip, limit)

@router.get("/ultimo", response_model=ArqueoCierreResponse, operation_id="get_arqueo_actual")
def obtener_ultimo_arqueo(db: DbSession, current_user: CurrentUser):
    """Obtener el último arqueo de cierre registrado"""
    service = ArqueoCierreService(db)
    return service.get_ultimo_cierre()

@router.get("/fecha/{fecha}", response_model=list[ArqueoCierreResponse])
def obtener_arqueos_por_fecha(
    fecha: date,
    db: DbSession,
    current_user: CurrentUser
):
    """Obtener todos los arqueos de una fecha específica (formato: YYYY-MM-DD)"""
    service = ArqueoCierreService(db)
    return service.get_by_fecha(fecha)

@router.get("/rango-fechas", response_model=list[ArqueoCierreResponse])
def obtener_arqueos_por_rango(
    fecha_inicio: date = Query(..., description="Fecha de inicio (YYYY-MM-DD)"),
    fecha_fin: date = Query(..., description="Fecha fin (YYYY-MM-DD)"),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Obtener arqueos en un rango de fechas"""
    service = ArqueoCierreService(db)
    return service.get_by_rango_fecha(fecha_inicio, fecha_fin)

@router.get("/exportar")
def exportar_arqueos(
    formato: Literal["csv", "excel", "pdf"] = Query(...),
    fecha_desde: Optional[date] = Query(None),
    fecha_hasta: Optional[date] = Query(None),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Exportar arqueos en formato CSV, Excel o PDF"""
    svc = ArqueoCierreService(db)
    
    # Si hay fechas, usar el rango, si no, obtener todos
    if fecha_desde and fecha_hasta:
        items = svc.get_by_rango_fecha(fecha_desde, fecha_hasta)
    else:
        items = svc.get_all(0, 50_000)

    filename_base = f"arqueos_{fecha_desde or 'inicio'}_a_{fecha_hasta or 'hoy'}"

    if formato == "csv":
        df = pd.DataFrame([{
            "Número Arqueo": a.arqueo,
            "Fecha": a.fecha_creacion.date(),
            "Apertura": a.ingreso_caja,
            "Ventas": a.ventas,
            "Patio": a.patio,
            "Gastos": a.egreso_total,
            "Créditos": a.creditos,
            "Sub Total": a.sub_total,
            "Débito": a.cuadre_manual,
            "Descuadre": "Sí" if a.descuadre == 1 else "No"
        } for a in items])
        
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
            "Número Arqueo": a.arqueo,
            "Fecha": a.fecha_creacion.date(),
            "Apertura": a.ingreso_caja,
            "Ventas": a.ventas,
            "Patio": a.patio,
            "Gastos": a.egreso_total,
            "Créditos": a.creditos,
            "Sub Total": a.sub_total,
            "Débito": a.cuadre_manual,
            "Descuadre": "Sí" if a.descuadre == 1 else "No"
        } for a in items])
        
        buffer = BytesIO()
        with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Arqueos")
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
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Enviar reporte de arqueos por email con PDF adjunto"""
    try:
        svc = ArqueoCierreService(db)
        
        # Si hay fechas, usar el rango, si no, obtener todos
        if request.fecha_desde and request.fecha_hasta:
            items = svc.get_by_rango_fecha(request.fecha_desde, request.fecha_hasta)
        else:
            items = svc.get_all(0, 50_000)

        buffer = generar_pdf_reporte(items, request.fecha_desde, request.fecha_hasta)
        
        filename = f"arqueos_{request.fecha_desde or 'inicio'}_a_{request.fecha_hasta or 'hoy'}.pdf"
        asunto = f"Reporte de Arqueos - {request.fecha_desde or 'inicio'} a {request.fecha_hasta or 'hoy'}"
        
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
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Programar reporte automático de arqueos"""
    print("=" * 60)
    print("🔵 INICIANDO PROGRAMACIÓN DE REPORTE DE ARQUEOS")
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
        job_id = f"reporte_{current_user.id}_arqueos_{request.frecuencia}_{timestamp}"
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
                
                svc = ArqueoCierreService(db_local)
                items = svc.get_by_rango_fecha(fecha_desde, fecha_hasta)
                
                buffer = generar_pdf_reporte(items, fecha_desde, fecha_hasta)
                
                enviar_email_con_pdf(
                    request.emails,
                    f"Reporte Automático de Arqueos - {fecha_desde} a {fecha_hasta}",
                    "Reporte generado automáticamente",
                    buffer,
                    f"arqueos_{fecha_desde}.pdf"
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
        
        reporte_data = ReporteProgramadoCreate(
            tipo_reporte='arqueos',
            frecuencia=request.frecuencia,
            hora=request.hora,
            emails=request.emails,
            configuracion=None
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

@router.get("/resumen/{fecha}", response_model=ArqueoCierreResumen)
def obtener_resumen_por_fecha(
    fecha: date,
    db: DbSession,
    current_user: CurrentUser
):
    """Obtener resumen de ventas y egresos de una fecha específica"""
    service = ArqueoCierreService(db)
    return service.get_resumen_por_fecha(fecha)

@router.get("/{arqueo_id}", response_model=ArqueoCierreResponse)
def obtener_arqueo(arqueo_id: int, db: DbSession, current_user: CurrentUser):
    """Obtener un arqueo de cierre por ID"""
    service = ArqueoCierreService(db)
    return service.get_by_id(arqueo_id)

@router.get("/{arqueo_id}/sumas-ventas")
def obtener_sumas_ventas_por_arqueo(
    arqueo_id: int,
    db: DbSession,
    current_user: CurrentUser
):
    """Obtener la suma de efectivo, nequi y datafono de las ventas asociadas a un arqueo"""
    service = ArqueoCierreService(db)
    return service.get_sumas_por_arqueo(arqueo_id)

@router.put("/{arqueo_id}", response_model=ArqueoCierreResponse)
def actualizar_arqueo(
    arqueo_id: int,
    arqueo: ArqueoCierreUpdate,
    db: DbSession,
    current_user: CurrentUser
):
    """
    Actualizar un arqueo de cierre existente
    
    Los totales se recalculan automáticamente si se modifican campos relacionados
    """
    service = ArqueoCierreService(db)
    return service.update(arqueo_id, arqueo)

@router.delete("/{arqueo_id}", status_code=204)
def eliminar_arqueo(arqueo_id: int, db: DbSession, current_user: CurrentUser):
    """Eliminar permanentemente un arqueo de cierre"""
    service = ArqueoCierreService(db)
    service.delete(arqueo_id)
    return None

# ========================================
# ENDPOINT: Notificar cierre de arqueo
# ========================================
@router.post("/arqueo/notificar-cierre")
async def notificar_cierre_arqueo(data: CierreArqueoNotificacion):
    """
    Notifica a todos los usuarios conectados que el arqueo fue cerrado.
    Se integra con tu SSE Manager existente.
    """
    try:
        # Preparar datos del evento
        evento_data = {
            "arqueo_anterior": data.arqueo_anterior,
            "arqueo_nuevo": data.arqueo_nuevo,
            "tipo": data.tipo,
            "mensaje": f"El arqueo {data.arqueo_anterior} ha sido cerrado. Nuevo arqueo: {data.arqueo_nuevo}",
            "timestamp": datetime.now().isoformat(),
            "usuario_id": data.usuario_id
        }
        
        # Obtener número de clientes antes de broadcast
        clientes_conectados = sse_manager.get_connected_clients_count()
        
        if clientes_conectados == 0:
            print("⚠️ No hay usuarios conectados para notificar el cierre")
            return {
                "success": True,
                "usuarios_notificados": 0,
                "mensaje": "No hay usuarios conectados"
            }
        
        # Broadcast usando tu SSE manager existente (async)
        await sse_manager.broadcast("cierre_arqueo", evento_data)
        
        print(f"✅ Cierre de arqueo notificado a {clientes_conectados} usuarios")
        
        return {
            "success": True,
            "usuarios_notificados": clientes_conectados,
            "arqueo_nuevo": data.arqueo_nuevo,
            "mensaje": f"Notificación enviada a {clientes_conectados} usuarios"
        }
        
    except Exception as e:
        print(f"❌ Error al notificar cierre de arqueo: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error al notificar cierre: {str(e)}")