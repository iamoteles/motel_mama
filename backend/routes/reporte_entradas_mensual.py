from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, extract, and_
from datetime import date, datetime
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

router = APIRouter(prefix="/reportes/entradas-mensual", tags=["Reporte Entradas Mensual"])

DbSession = Annotated[Session, Depends(get_db)]

def get_current_user(token: TokenDep, db: DbSession):
    from services.auth import AuthService
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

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


class EnviarEmailRequest(BaseModel):
    destinatarios: List[EmailStr]
    mensaje: str = ""
    mes_inicio: Optional[int] = None
    anio_inicio: Optional[int] = None
    mes_fin: Optional[int] = None
    anio_fin: Optional[int] = None


class ProgramarReporteRequest(BaseModel):
    frecuencia: str
    emails: List[EmailStr]
    hora: str


def get_reporte_mensual(db: Session, mes_inicio=None, anio_inicio=None, mes_fin=None, anio_fin=None):
    """
    Obtener entradas por mes con comparación mes a mes.
    Lógica de filtros:
    - Solo año inicio: desde ese año hasta hoy
    - Año inicio y año fin: rango entre esos años
    - Solo año fin: desde el inicio hasta ese año
    - Nada: todo sin filtro
    """
    from models.venta import VentaDB
    
    # Construir filtros de fecha según la lógica solicitada
    filtros = []
    hoy = datetime.now()
    
    # Caso 1: Solo año inicio especificado → desde ese año hasta hoy
    if anio_inicio and not anio_fin:
        fecha_inicio = date(int(anio_inicio), 1, 1)  # 1 de enero del año inicio
        filtros.append(VentaDB.created_at >= fecha_inicio)
        # No hay fecha fin, trae hasta hoy automáticamente
    
    # Caso 2: Año inicio y año fin especificados → rango completo
    elif anio_inicio and anio_fin:
        fecha_inicio = date(int(anio_inicio), 1, 1)  # 1 de enero año inicio
        
        # Si hay mes específico, usarlo, si no, fin de año
        if mes_fin:
            # Último día del mes fin
            if int(mes_fin) == 12:
                fecha_fin = date(int(anio_fin) + 1, 1, 1)
            else:
                fecha_fin = date(int(anio_fin), int(mes_fin) + 1, 1)
        else:
            # Fin del año fin (31 de diciembre + 1 día para el <)
            fecha_fin = date(int(anio_fin) + 1, 1, 1)
        
        # Ajustar fecha inicio si hay mes específico
        if mes_inicio:
            fecha_inicio = date(int(anio_inicio), int(mes_inicio), 1)
        
        filtros.append(VentaDB.created_at >= fecha_inicio)
        filtros.append(VentaDB.created_at < fecha_fin)
    
    # Caso 3: Solo año fin especificado → desde el inicio hasta ese año
    elif anio_fin and not anio_inicio:
        # Desde el inicio de los tiempos (o un año muy antiguo) hasta fin del año especificado
        fecha_fin = date(int(anio_fin) + 1, 1, 1)  # 1 de enero del año siguiente
        
        if mes_fin:
            if int(mes_fin) == 12:
                fecha_fin = date(int(anio_fin) + 1, 1, 1)
            else:
                fecha_fin = date(int(anio_fin), int(mes_fin) + 1, 1)
        
        filtros.append(VentaDB.created_at < fecha_fin)
    
    # Caso 4: Nada especificado → sin filtro de fecha (todos los registros)
    # No se agregan filtros
    
    # Query agrupado por año y mes
    query = db.query(
        extract('year', VentaDB.created_at).label('anio'),
        extract('month', VentaDB.created_at).label('mes'),
        func.count(VentaDB.id).label('total_entradas')
    )
    
    if filtros:
        query = query.filter(and_(*filtros))
    
    resultados = query.group_by(
        extract('year', VentaDB.created_at),
        extract('month', VentaDB.created_at)
    ).order_by(
        extract('year', VentaDB.created_at).asc(),
        extract('month', VentaDB.created_at).asc()
    ).all()
    
    # Procesar resultados y calcular tendencias
    data = []
    meses_nombres = {
        1: 'Enero', 2: 'Febrero', 3: 'Marzo', 4: 'Abril',
        5: 'Mayo', 6: 'Junio', 7: 'Julio', 8: 'Agosto',
        9: 'Septiembre', 10: 'Octubre', 11: 'Noviembre', 12: 'Diciembre'
    }
    
    for i, r in enumerate(resultados):
        anio = int(r.anio)
        mes = int(r.mes)
        entradas = int(r.total_entradas)
        
        # Calcular tendencia comparando con mes anterior
        tendencia = 'igual'  # Por defecto
        diferencia = 0
        
        if i > 0:
            entradas_anterior = int(resultados[i-1].total_entradas)
            diferencia = entradas - entradas_anterior
            
            if diferencia > 0:
                tendencia = 'subio'
            elif diferencia < 0:
                tendencia = 'bajo'
            else:
                tendencia = 'igual'
        
        data.append({
            "anio": anio,
            "mes": mes,
            "mes_nombre": meses_nombres[mes],
            "mes_anio": f"{meses_nombres[mes]} {anio}",
            "total_entradas": entradas,
            "tendencia": tendencia,
            "diferencia": abs(diferencia) if i > 0 else 0
        })
    
    # Invertir orden para mostrar de más reciente a más antiguo (descendente)
    data.reverse()
    
    total_general = sum(r.total_entradas for r in resultados)
    
    return {
        "detalle": data,
        "total_general": total_general,
        "total_meses": len(data)
    }


@router.get("/reporte")
def get_reporte_entradas_mensual(
    mes_inicio: Optional[int] = Query(None, ge=1, le=12),
    anio_inicio: Optional[int] = Query(None, ge=2000),
    mes_fin: Optional[int] = Query(None, ge=1, le=12),
    anio_fin: Optional[int] = Query(None, ge=2000),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Reporte de entradas por meses con tendencias.
    Filtros opcionales: mes/año inicio y mes/año fin.
    Orden: De mes más actual a más antiguo (descendente).
    """
    try:
        resultado = get_reporte_mensual(db, mes_inicio, anio_inicio, mes_fin, anio_fin)
        
        return {
            "success": True,
            "total_meses": resultado["total_meses"],
            "total_general_entradas": resultado["total_general"],
            "filtros": {
                "mes_inicio": mes_inicio,
                "anio_inicio": anio_inicio,
                "mes_fin": mes_fin,
                "anio_fin": anio_fin
            },
            "data": resultado["detalle"]
        }
        
    except Exception as e:
        print(f"❌ Error obteniendo reporte mensual: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/exportar")
def exportar_reporte(
    formato: str = Query("excel", regex="^(csv|excel|pdf)$"),
    mes_inicio: Optional[int] = Query(None),
    anio_inicio: Optional[int] = Query(None),
    mes_fin: Optional[int] = Query(None),
    anio_fin: Optional[int] = Query(None),
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """Exportar reporte de entradas mensual"""
    try:
        resultado = get_reporte_mensual(db, mes_inicio, anio_inicio, mes_fin, anio_fin)
        datos = resultado["detalle"]
        
        # Nombre archivo
        filename_base = f"entradas_mensual_{datetime.now().strftime('%Y%m%d')}"
        
        # CSV
        if formato == "csv":
            output = StringIO()
            output.write("Mes y Año,Tendencia,Cantidad Entradas,Diferencia\n")
            for r in datos:
                tendencia_texto = {'subio': 'Subió', 'bajo': 'Bajó', 'igual': 'Igual'}[r['tendencia']]
                output.write(f"{r['mes_anio']},{tendencia_texto},{r['total_entradas']},{r['diferencia']}\n")
            output.seek(0)
            return StreamingResponse(
                iter([output.getvalue()]),
                media_type="text/csv",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.csv"}
            )
        
        # EXCEL
        elif formato == "excel":
            df = pd.DataFrame([{
                "Mes y Año": r['mes_anio'],
                "Tendencia": {'subio': '↑ Subió', 'bajo': '↓ Bajó', 'igual': '= Igual'}[r['tendencia']],
                "Cantidad Entradas": r['total_entradas'],
                "Diferencia": r['diferencia']
            } for r in datos])
            
            buffer = BytesIO()
            with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
                df.to_excel(writer, index=False, sheet_name="Entradas Mensual")
            buffer.seek(0)
            return StreamingResponse(
                buffer,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.xlsx"}
            )
        
        # PDF
        elif formato == "pdf":
            buffer = generar_pdf(datos, resultado["total_general"], mes_inicio, anio_inicio, mes_fin, anio_fin)
            return StreamingResponse(
                buffer,
                media_type="application/pdf",
                headers={"Content-Disposition": f"attachment; filename={filename_base}.pdf"}
            )
            
    except Exception as e:
        print(f"❌ Error exportando: {e}")
        raise HTTPException(status_code=500, detail=str(e))


def generar_pdf(datos, total_general, mes_inicio, anio_inicio, mes_fin, anio_fin):
    """Generar PDF del reporte mensual con símbolos de tendencia"""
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
    
    elements.append(Paragraph("Reporte de Entradas por Mes", title_style))
    elements.append(Spacer(1, 0.2*inch))
    
    # Info filtros
    info_style = styles['Normal']
    if mes_inicio and anio_inicio and mes_fin and anio_fin:
        periodo = f"{mes_inicio}/{anio_inicio} a {mes_fin}/{anio_fin}"
    else:
        periodo = "Todos los meses disponibles"
    elements.append(Paragraph(f"<b>Período:</b> {periodo}", info_style))
    elements.append(Paragraph(f"<b>Total General:</b> {total_general} entradas", info_style))
    elements.append(Paragraph(f"<b>Fecha generación:</b> {datetime.now().strftime('%d/%m/%Y')}", info_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Tabla
    data = [['#', 'Mes y Año', 'Tendencia', 'Cantidad Entradas', 'Diferencia']]
    
    for idx, r in enumerate(datos, 1):
        # Símbolos para el PDF
        simbolo = {'subio': '↑', 'bajo': '↓', 'igual': '='}[r['tendencia']]
        color = {'subio': 'green', 'bajo': 'red', 'igual': 'gray'}[r['tendencia']]
        
        data.append([
            str(idx),
            r['mes_anio'],
            simbolo,
            str(r['total_entradas']),
            str(r['diferencia']) if r['diferencia'] > 0 else '-'
        ])
    
    table = Table(data, colWidths=[0.6*inch, 2.5*inch, 1*inch, 1.8*inch, 1.2*inch])
    
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3b82f6')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 11),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('TOPPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.white),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.HexColor('#1f2937')),
        ('ALIGN', (0, 1), (0, -1), 'CENTER'),
        ('ALIGN', (2, 1), (4, -1), 'CENTER'),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 10),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e5e7eb')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f9fafb')]),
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
                <h2>Reporte de Entradas por Mes</h2>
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
        resultado = get_reporte_mensual(
            db, 
            request.mes_inicio, 
            request.anio_inicio, 
            request.mes_fin, 
            request.anio_fin
        )
        
        buffer = generar_pdf(
            resultado["detalle"], 
            resultado["total_general"],
            request.mes_inicio,
            request.anio_inicio,
            request.mes_fin,
            request.anio_fin
        )
        
        filename = f"entradas_mensual_{datetime.now().strftime('%Y%m%d')}.pdf"
        asunto = "Reporte de Entradas por Mes"
        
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
        job_id = f"reporte_{current_user.id}_entradas_mensual_{request.frecuencia}_{timestamp}"
        
        def enviar_reporte_programado():
            from config.database import SessionLocal
            db_local = SessionLocal()
            
            try:
                # Por defecto, últimos 12 meses
                hoy = datetime.now()
                resultado = get_reporte_mensual(db_local)
                
                buffer = generar_pdf(
                    resultado["detalle"], 
                    resultado["total_general"],
                    None, None, None, None
                )
                
                asunto = f"Reporte Automático - Entradas por Mes - {hoy.strftime('%B %Y')}"
                
                enviar_email_con_pdf(
                    request.emails,
                    asunto,
                    "Reporte generado automáticamente",
                    buffer,
                    f"entradas_mensual_{hoy.strftime('%Y%m')}.pdf"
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