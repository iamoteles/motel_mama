from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from datetime import date, time as dt_time, timedelta, datetime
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

router = APIRouter(prefix="/habitaciones/historial", tags=["Historial Habitaciones"])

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

# Importar scheduler
try:
    from routes.reportes_programados import scheduler
except ImportError:
    from apscheduler.schedulers.asyncio import AsyncIOScheduler
    scheduler = AsyncIOScheduler()


class EliminacionCreate(BaseModel):
    id_usuario_activo: int
    id_usuario_accion: int
    id_habitacion: int
    nombre_habitacion: str
    hora_ingreso: str
    hora_salida: str
    minutos_transcurridos: int
    arqueo: int


class EnviarEmailRequest(BaseModel):
    destinatarios: List[EmailStr]
    mensaje: str = ""
    fecha_inicio: Optional[date] = None
    fecha_fin: Optional[date] = None
    arqueo: Optional[int] = None
    accion: Optional[str] = None


class ProgramarReporteRequest(BaseModel):
    frecuencia: str
    emails: List[EmailStr]
    hora: str
    arqueo: Optional[int] = None
    accion: Optional[str] = None


@router.post("/eliminacion")
def registrar_eliminacion(
    data: EliminacionCreate,
    db: DbSession = None,
    current_user: CurrentUser = None
):
    try:
        from repositories.habitacion_historial import HabitacionHistorialRepository
        
        repo = HabitacionHistorialRepository(db)
        
        hora_ingreso = dt_time.fromisoformat(data.hora_ingreso)
        hora_salida = dt_time.fromisoformat(data.hora_salida)
        
        registro = repo.crear_registro({
            'id_usuario_activo': data.id_usuario_activo,
            'id_usuario_accion': data.id_usuario_accion,
            'id_habitacion': data.id_habitacion,
            'nombre_habitacion': data.nombre_habitacion,
            'accion': 'eliminacion',
            'hora_ingreso': hora_ingreso,
            'hora_salida': hora_salida,
            'minutos_transcurridos': data.minutos_transcurridos,
            'id_venta': None,
            'monto_facturado': None,
            'arqueo': data.arqueo
        })
        
        print(f"📝 Historial: Eliminación guardada - Activó: {data.id_usuario_activo}, Eliminó: {data.id_usuario_accion}")
        
        return {
            "success": True,
            "message": "Eliminación registrada en historial",
            "id": registro.id
        }
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error guardando eliminación: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("")
def get_historial(
    fecha_inicio: Optional[date] = Query(None),
    fecha_fin: Optional[date] = Query(None),
    id_usuario_activo: Optional[int] = Query(None),
    id_usuario_accion: Optional[int] = Query(None),
    id_habitacion: Optional[int] = Query(None),
    arqueo: Optional[int] = Query(None),
    accion: Optional[str] = Query(None),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    try:
        from repositories.habitacion_historial import HabitacionHistorialRepository
        from models.usuario import UsuarioDB
        
        repo = HabitacionHistorialRepository(db)
        
        # Prioridad 1: Arqueo (ignora fechas)
        if arqueo:
            registros = repo.get_by_arqueo(arqueo)
        # Prioridad 2: Filtros específicos con fechas
        elif id_usuario_activo or id_usuario_accion or id_habitacion:
            if not fecha_inicio or not fecha_fin:
                fecha_fin = date.today() + timedelta(days=1)
                fecha_inicio = fecha_fin - timedelta(days=30)
            else:
                fecha_fin = fecha_fin + timedelta(days=1)
            
            if id_usuario_activo:
                registros = repo.get_by_usuario_activo(id_usuario_activo, fecha_inicio, fecha_fin)
            elif id_usuario_accion:
                registros = repo.get_by_usuario_accion(id_usuario_accion, fecha_inicio, fecha_fin)
            elif id_habitacion:
                registros = repo.get_by_habitacion(id_habitacion, fecha_inicio, fecha_fin)
        # Prioridad 3: Solo rango de fechas
        else:
            if not fecha_inicio or not fecha_fin:
                fecha_fin = date.today() + timedelta(days=1)
                fecha_inicio = fecha_fin - timedelta(days=30)
            else:
                fecha_fin = fecha_fin + timedelta(days=1)
            
            registros = repo.get_by_fecha_range(fecha_inicio, fecha_fin)
        
        # Filtrar por acción si se especifica
        if accion:
            registros = [r for r in registros if r.accion == accion]
        
        # Obtener nombres de usuarios
        usuarios_dict = {}
        for r in registros:
            if r.id_usuario_activo not in usuarios_dict:
                usuario = db.query(UsuarioDB).filter(UsuarioDB.id == r.id_usuario_activo).first()
                usuarios_dict[r.id_usuario_activo] = usuario.nombre if usuario else "N/A"
            
            if r.id_usuario_accion not in usuarios_dict:
                usuario = db.query(UsuarioDB).filter(UsuarioDB.id == r.id_usuario_accion).first()
                usuarios_dict[r.id_usuario_accion] = usuario.nombre if usuario else "N/A"
        
        resultado = []
        for r in registros:
            resultado.append({
                "id": r.id,
                "id_usuario_activo": r.id_usuario_activo,
                "nombre_usuario_activo": usuarios_dict.get(r.id_usuario_activo, "N/A"),
                "id_usuario_accion": r.id_usuario_accion,
                "nombre_usuario_accion": usuarios_dict.get(r.id_usuario_accion, "N/A"),
                "id_habitacion": r.id_habitacion,
                "nombre_habitacion": r.nombre_habitacion,
                "accion": r.accion,
                "hora_ingreso": r.hora_ingreso.strftime("%H:%M:%S"),
                "hora_salida": r.hora_salida.strftime("%H:%M:%S"),
                "minutos_transcurridos": r.minutos_transcurridos,
                "id_venta": r.id_venta,
                "monto_facturado": float(r.monto_facturado) if r.monto_facturado else None,
                "arqueo": r.arqueo,
                "fecha_creacion": r.fecha_creacion.isoformat()
            })
        
        return {
            "success": True,
            "total": len(resultado),
            "data": resultado
        }
        
    except Exception as e:
        print(f"❌ Error obteniendo historial: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/exportar")
def exportar_historial(
    formato: str = Query("excel", regex="^(csv|excel|pdf)$"),
    fecha_inicio: Optional[date] = Query(None),
    fecha_fin: Optional[date] = Query(None),
    arqueo: Optional[int] = Query(None),
    accion: Optional[str] = Query(None),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Exportar historial de habitaciones
    Formatos: csv, excel, pdf
    """
    try:
        from repositories.habitacion_historial import HabitacionHistorialRepository
        from models.usuario import UsuarioDB
        
        repo = HabitacionHistorialRepository(db)
        
        # Obtener datos con filtros
        if arqueo:
            registros = repo.get_by_arqueo(arqueo)
        elif fecha_inicio and fecha_fin:
            fecha_fin_ajustada = fecha_fin + timedelta(days=1)
            registros = repo.get_by_fecha_range(fecha_inicio, fecha_fin_ajustada)
        else:
            fecha_fin = date.today() + timedelta(days=1)
            fecha_inicio = fecha_fin - timedelta(days=30)
            registros = repo.get_by_fecha_range(fecha_inicio, fecha_fin)
        
        if accion:
            registros = [r for r in registros if r.accion == accion]
        
        # Obtener nombres de usuarios
        usuarios_dict = {}
        for r in registros:
            if r.id_usuario_activo not in usuarios_dict:
                usuario = db.query(UsuarioDB).filter(UsuarioDB.id == r.id_usuario_activo).first()
                usuarios_dict[r.id_usuario_activo] = usuario.nombre if usuario else "N/A"
            
            if r.id_usuario_accion not in usuarios_dict:
                usuario = db.query(UsuarioDB).filter(UsuarioDB.id == r.id_usuario_accion).first()
                usuarios_dict[r.id_usuario_accion] = usuario.nombre if usuario else "N/A"
        
        # Nombre base del archivo
        if arqueo:
            filename_base = f"historial_habitaciones_arqueo_{arqueo}_{date.today().strftime('%Y%m%d')}"
        else:
            filename_base = f"historial_habitaciones_{date.today().strftime('%Y%m%d')}"
        
        # CSV
        if formato == "csv":
            output = StringIO()
            output.write("ID,Fecha,Habitación,Acción,Hora Ingreso,Hora Salida,Minutos,Monto,UsuarioDB Activo,UsuarioDB Acción,Arqueo\n")
            
            for r in registros:
                output.write(f"{r.id},"
                           f"{r.fecha_creacion.strftime('%d/%m/%Y')},"
                           f"{r.nombre_habitacion},"
                           f"{r.accion.capitalize()},"
                           f"{r.hora_ingreso.strftime('%H:%M:%S')},"
                           f"{r.hora_salida.strftime('%H:%M:%S')},"
                           f"{r.minutos_transcurridos},"
                           f"{float(r.monto_facturado) if r.monto_facturado else 0},"
                           f"{usuarios_dict.get(r.id_usuario_activo, 'N/A')},"
                           f"{usuarios_dict.get(r.id_usuario_accion, 'N/A')},"
                           f"{r.arqueo}\n")
            
            output.seek(0)
            return StreamingResponse(
                iter([output.getvalue()]),
                media_type="text/csv",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.csv"}
            )
        
        # EXCEL
        elif formato == "excel":
            df = pd.DataFrame([{
                "ID": r.id,
                "Fecha": r.fecha_creacion.date(),
                "Habitación": r.nombre_habitacion,
                "Acción": r.accion.capitalize(),
                "Hora Ingreso": r.hora_ingreso.strftime('%H:%M:%S'),
                "Hora Salida": r.hora_salida.strftime('%H:%M:%S'),
                "Minutos": r.minutos_transcurridos,
                "Monto": float(r.monto_facturado) if r.monto_facturado else 0,
                "UsuarioDB Activo": usuarios_dict.get(r.id_usuario_activo, 'N/A'),
                "UsuarioDB Acción": usuarios_dict.get(r.id_usuario_accion, 'N/A'),
                "Arqueo": r.arqueo
            } for r in registros])
            
            buffer = BytesIO()
            with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
                df.to_excel(writer, index=False, sheet_name="Historial")
            buffer.seek(0)
            
            return StreamingResponse(
                buffer,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.xlsx"}
            )
        
        # PDF
        elif formato == "pdf":
            buffer = generar_pdf_historial(registros, usuarios_dict, fecha_inicio, fecha_fin, arqueo, accion)
            return StreamingResponse(
                buffer,
                media_type="application/pdf",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.pdf"}
            )
            
    except Exception as e:
        print(f"❌ Error exportando historial: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


def generar_pdf_historial(registros, usuarios_dict, fecha_inicio, fecha_fin, arqueo, accion):
    """Generar PDF del historial"""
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
    
    elements.append(Paragraph("Historial de Habitaciones", title_style))
    elements.append(Spacer(1, 0.2*inch))
    
    # Información de filtros
    info_style = styles['Normal']
    if arqueo:
        elements.append(Paragraph(f"<b>Arqueo:</b> {arqueo}", info_style))
    elif fecha_inicio and fecha_fin:
        elements.append(Paragraph(f"<b>Período:</b> {fecha_inicio} a {fecha_fin}", info_style))
    
    if accion:
        elements.append(Paragraph(f"<b>Acción:</b> {accion.capitalize()}", info_style))
    
    elements.append(Paragraph(f"<b>Fecha de generación:</b> {datetime.now().strftime('%d/%m/%Y %H:%M')}", info_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Tabla
    data = [['#', 'Fecha', 'Habitación', 'Acción', 'H.Ingreso', 'H.Salida', 'Min', 'Monto', 'U.Activo', 'U.Acción', 'Arqueo']]
    
    total_minutos = 0
    total_monto = 0
    
    for idx, r in enumerate(registros, 1):
        data.append([
            str(idx),
            r.fecha_creacion.strftime('%d/%m/%Y'),
            r.nombre_habitacion,
            r.accion.capitalize()[:4],
            r.hora_ingreso.strftime('%H:%M'),
            r.hora_salida.strftime('%H:%M'),
            str(r.minutos_transcurridos),
            f"${float(r.monto_facturado):,.0f}" if r.monto_facturado else "-",
            usuarios_dict.get(r.id_usuario_activo, 'N/A'),
            usuarios_dict.get(r.id_usuario_accion, 'N/A'),
            str(r.arqueo)
        ])
        total_minutos += r.minutos_transcurridos
        if r.monto_facturado:
            total_monto += float(r.monto_facturado)
    
    # Totales
    eliminaciones = len([r for r in registros if r.accion == 'eliminacion'])
    facturaciones = len([r for r in registros if r.accion == 'facturacion'])
    
    data.append(['', 'TOTALES:', f"{len(registros)} reg", f"E:{eliminaciones} F:{facturaciones}", 
                 '', '', str(total_minutos), f"${total_monto:,.0f}", '', '', ''])
    
    table = Table(data, colWidths=[0.3*inch, 0.8*inch, 0.9*inch, 0.6*inch, 0.7*inch, 0.7*inch, 
                                   0.5*inch, 0.9*inch, 1*inch, 1*inch, 0.6*inch])
    
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3b82f6')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 8),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('TOPPADDING', (0, 0), (-1, 0), 8),
        ('BACKGROUND', (0, 1), (-1, -2), colors.white),
        ('TEXTCOLOR', (0, 1), (-1, -2), colors.HexColor('#1f2937')),
        ('ALIGN', (0, 1), (0, -2), 'CENTER'),
        ('ALIGN', (6, 1), (7, -2), 'RIGHT'),
        ('FONTNAME', (0, 1), (-1, -2), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -2), 7),
        ('GRID', (0, 0), (-1, -2), 0.5, colors.HexColor('#e5e7eb')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('ROWBACKGROUNDS', (0, 1), (-1, -2), [colors.white, colors.HexColor('#f9fafb')]),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#f3f4f6')),
        ('TEXTCOLOR', (0, -1), (-1, -1), colors.HexColor('#1f2937')),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, -1), (-1, -1), 8),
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
                <h2>Historial de Habitaciones</h2>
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
        from repositories.habitacion_historial import HabitacionHistorialRepository
        from models.usuario import UsuarioDB
        
        repo = HabitacionHistorialRepository(db)
        
        # Obtener datos
        if request.arqueo:
            registros = repo.get_by_arqueo(request.arqueo)
        elif request.fecha_inicio and request.fecha_fin:
            fecha_fin_ajustada = request.fecha_fin + timedelta(days=1)
            registros = repo.get_by_fecha_range(request.fecha_inicio, fecha_fin_ajustada)
        else:
            fecha_fin = date.today() + timedelta(days=1)
            fecha_inicio = fecha_fin - timedelta(days=30)
            registros = repo.get_by_fecha_range(fecha_inicio, fecha_fin)
        
        if request.accion:
            registros = [r for r in registros if r.accion == request.accion]
        
        # Obtener nombres de usuarios
        usuarios_dict = {}
        for r in registros:
            if r.id_usuario_activo not in usuarios_dict:
                usuario = db.query(UsuarioDB).filter(UsuarioDB.id == r.id_usuario_activo).first()
                usuarios_dict[r.id_usuario_activo] = usuario.nombre if usuario else "N/A"
            
            if r.id_usuario_accion not in usuarios_dict:
                usuario = db.query(UsuarioDB).filter(UsuarioDB.id == r.id_usuario_accion).first()
                usuarios_dict[r.id_usuario_accion] = usuario.nombre if usuario else "N/A"
        
        # Generar PDF
        buffer = generar_pdf_historial(
            registros, usuarios_dict, 
            request.fecha_inicio, request.fecha_fin, 
            request.arqueo, request.accion
        )
        
        # Preparar nombre de archivo y asunto
        if request.arqueo:
            filename = f"historial_habitaciones_arqueo_{request.arqueo}.pdf"
            asunto = f"Historial de Habitaciones - Arqueo {request.arqueo}"
        else:
            filename = f"historial_habitaciones_{request.fecha_inicio or 'inicio'}_a_{request.fecha_fin or 'hoy'}.pdf"
            asunto = f"Historial de Habitaciones - {request.fecha_inicio or 'inicio'} a {request.fecha_fin or 'hoy'}"
        
        # Enviar email en background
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


@router.post("/programar-reporte")
async def programar_reporte_automatico(
    request: ProgramarReporteRequest,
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
        job_id = f"reporte_{current_user.id}_historial_habitaciones_{request.frecuencia}_{timestamp}"
        
        # Función que se ejecutará
        def enviar_reporte_programado():
            from config.database import SessionLocal
            from repositories.habitacion_historial import HabitacionHistorialRepository
            from models.usuario import UsuarioDB
            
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
                
                repo = HabitacionHistorialRepository(db_local)
                
                if request.arqueo:
                    registros = repo.get_by_arqueo(request.arqueo)
                else:
                    registros = repo.get_by_fecha_range(fecha_inicio, fecha_fin + timedelta(days=1))
                
                if request.accion:
                    registros = [r for r in registros if r.accion == request.accion]
                
                # Obtener nombres de usuarios
                usuarios_dict = {}
                for r in registros:
                    if r.id_usuario_activo not in usuarios_dict:
                        usuario = db_local.query(UsuarioDB).filter(UsuarioDB.id == r.id_usuario_activo).first()
                        usuarios_dict[r.id_usuario_activo] = usuario.nombre if usuario else "N/A"
                    
                    if r.id_usuario_accion not in usuarios_dict:
                        usuario = db_local.query(UsuarioDB).filter(UsuarioDB.id == r.id_usuario_accion).first()
                        usuarios_dict[r.id_usuario_accion] = usuario.nombre if usuario else "N/A"
                
                buffer = generar_pdf_historial(registros, usuarios_dict, fecha_inicio, fecha_fin, request.arqueo, request.accion)
                
                enviar_email_con_pdf(
                    request.emails,
                    f"Reporte Automático - Historial Habitaciones - {fecha_inicio} a {fecha_fin}",
                    "Reporte generado automáticamente",
                    buffer,
                    f"historial_habitaciones_{fecha_inicio}.pdf"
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