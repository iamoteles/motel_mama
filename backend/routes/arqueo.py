from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from config.security import TokenDep
from services.arqueo import ArqueoService
from services.auth import AuthService
from schemas.arqueo import ArqueoUpdate, ArqueoResponse
from schemas.usuario import UsuarioResponse
from io import BytesIO
from fastapi.responses import StreamingResponse
from fastapi import BackgroundTasks, HTTPException
from pydantic import BaseModel, EmailStr
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.lib.enums import TA_CENTER
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication

class EnviarConsolidadoEmailRequest(BaseModel):
    arqueo_id: int
    cuadre_manual: float
    destinatarios: list[EmailStr]
    mensaje: str = ""

class EmailEnviadoResponse(BaseModel):
    success: bool
    message: str

DbSession = Annotated[Session, Depends(get_db)]
router = APIRouter(prefix="/arqueo", tags=["Arqueo"])

def get_current_user(token: TokenDep, db: DbSession) -> UsuarioResponse:
    auth_service = AuthService(db)
    return auth_service.get_current_user(token, db)

CurrentUser = Annotated[UsuarioResponse, Depends(get_current_user)]

def generar_pdf_consolidado(consolidado: dict, db: Session, cuadre_manual: float):
    from datetime import datetime

    buffer = BytesIO()
    ancho_factura = 3.5 * inch
    doc = SimpleDocTemplate(
        buffer,
        pagesize=(ancho_factura, 11 * inch),
        topMargin=0.2 * inch,
        bottomMargin=0.2 * inch,
        leftMargin=0.2 * inch,
        rightMargin=0.2 * inch
    )
    elements = []
    styles = getSampleStyleSheet()

    estilo_centro = ParagraphStyle(
        'centro', parent=styles['Normal'], alignment=TA_CENTER, fontSize=9, spaceAfter=4
    )
    estilo_derecha = ParagraphStyle(
        'derecha', parent=styles['Normal'], alignment=2, fontSize=9, spaceAfter=4
    )
    estizo_titulo = ParagraphStyle(
        'titulo', parent=styles['Normal'], alignment=TA_CENTER, fontSize=11, spaceAfter=6, textColor=colors.black
    )

    # ---------- ENCABEZADO ----------
    from services.empresa import get_empresa_raw

    empresa = get_empresa_raw(db)   # db ya está disponible en la función

    elements.append(Paragraph(empresa["nombre"], estizo_titulo))
    elements.append(Paragraph(f"NIT: {empresa['nit']}", estilo_centro))
    elements.append(Paragraph(empresa["direccion"], estilo_centro))
    elements.append(Paragraph(f"Tel: {empresa['telefono']}", estilo_centro))
    elements.append(Paragraph("Fecha: " + datetime.now().strftime("%d/%m/%Y %I:%M %p"), estilo_centro))
    elements.append(Paragraph("-" * 40, estilo_centro))
    elements.append(Paragraph(f"CONSOLIDADO ARQUEO Nº {consolidado['arqueo_id']}", estilo_centro))
    elements.append(Paragraph("-" * 40, estilo_centro))
    elements.append(Spacer(1, 0.1 * inch))

    # ---------- 1. PATIO ----------
    elements.append(Paragraph("<b>VENTAS PATIO</b>", estizo_titulo))
    data = [["Producto", "Cant", "Total"]]
    total_patio = 0
    patio_items = consolidado.get("ingresos", {}).get("patio", {}).get("productos", [])
    if patio_items:
        for p in patio_items:
            data.append([p["producto"][:18], str(p.get("total_cantidad", 0)), f"${float(p.get('total_venta', 0)):,.0f}"])
            total_patio += float(p.get("total_venta", 0))
    else:
        data.append(["-", "-", "$0"])
    data.append(["", "TOTAL", f"${total_patio:,.0f}"])
    t = Table(data, colWidths=[1.4 * inch, 0.4 * inch, 0.8 * inch])
    t.setStyle(TableStyle([
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -2), 0.25, colors.grey),
        ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
        ('FONTNAME', (-1, -1), (-1, -1), 'Helvetica-Bold'),
    ]))
    elements.append(t)
    elements.append(Spacer(1, 0.1 * inch))

    # ---------- 2. CAJA MENOR ----------
    elements.append(Paragraph("<b>CAJA MENOR</b>", estizo_titulo))
    data = [["Descripción", "Total"]]
    total_cm = 0
    cm_items = consolidado.get("ingresos", {}).get("caja_menor", {}).get("items", [])
    if cm_items:
        for c in cm_items:
            data.append([c.get("descripcion", "-")[:22], f"${float(c.get('monto', 0)):,.0f}"])
            total_cm += float(c.get("monto", 0))
    else:
        data.append(["-", "$0"])
    data.append(["TOTAL", f"${total_cm:,.0f}"])
    t = Table(data, colWidths=[1.8 * inch, 1 * inch])
    t.setStyle(TableStyle([
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -2), 0.25, colors.grey),
        ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
        ('FONTNAME', (-1, -1), (-1, -1), 'Helvetica-Bold'),
    ]))
    elements.append(t)
    elements.append(Spacer(1, 0.1 * inch))

    # ---------- 3. VENTAS HABITACIONES ----------
    elements.append(Paragraph("<b>VENTAS HABITACIONES</b>", estizo_titulo))
    data = [["Hab", "Min", "Total"]]
    total_hab = 0
    hab_items = consolidado.get("ingresos", {}).get("ventas", {}).get("habitaciones", [])
    if hab_items:
        for v in hab_items:
            data.append([str(v.get("habitacion", "-")), str(v.get("duration_minutes", 0)), f"${float(v.get('total', 0)):,.0f}"])
            total_hab += float(v.get("total", 0))
    else:
        data.append(["-", "-", "$0"])
    data.append(["", "TOTAL", f"${total_hab:,.0f}"])
    t = Table(data, colWidths=[0.8 * inch, 0.8 * inch, 1 * inch])
    t.setStyle(TableStyle([
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -2), 0.25, colors.grey),
        ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
        ('FONTNAME', (-1, -1), (-1, -1), 'Helvetica-Bold'),
    ]))
    elements.append(t)
    elements.append(Spacer(1, 0.1 * inch))

    # ---------- 4. PRODUCTOS VENDIDOS (DE LAS VENTAS) ----------
    elements.append(Paragraph("<b>PRODUCTOS VENDIDOS</b>", estizo_titulo))
    data = [["Producto", "Cant", "Total"]]
    total_prod = 0
    prod_items = consolidado.get("ingresos", {}).get("ventas", {}).get("productos", [])
    if prod_items:
        for p in prod_items:
            desc = p.get("product_description", "-")[:18]
            cant = str(p.get("quantity", 0))
            sub = f"${float(p.get('subtotal', 0)):,.0f}"
            data.append([desc, cant, sub])
            total_prod += float(p.get("subtotal", 0))
    else:
        data.append(["-", "-", "$0"])
    data.append(["", "TOTAL", f"${total_prod:,.0f}"])
    t = Table(data, colWidths=[1.4 * inch, 0.4 * inch, 0.8 * inch])
    t.setStyle(TableStyle([
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -2), 0.25, colors.grey),
        ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
        ('FONTNAME', (-1, -1), (-1, -1), 'Helvetica-Bold'),
    ]))
    elements.append(t)
    elements.append(Spacer(1, 0.1 * inch))

    # ---------- 5. EGRESOS ----------
    elements.append(Paragraph("<b>EGRESOS</b>", estizo_titulo))
    data = [["Concepto", "Monto", "Crédito"]]
    total_eg_monto = 0
    total_eg_credito = 0

    # 5.a GASTOS PROVEEDORES
    prov_items = consolidado.get("egresos", {}).get("gastos_proveedores", {}).get("items", [])
    if prov_items:
        elements.append(Paragraph("<b>Gastos Proveedores</b>", estilo_centro))
        data = [["Concepto", "Monto", "Crédito"]]
        for g in prov_items:
            data.append([g.get("factura", "-")[:18], f"${float(g.get('monto', 0)):,.0f}", f"${float(g.get('credito', 0)):,.0f}"])
            total_eg_monto += float(g.get("monto", 0))
            total_eg_credito += float(g.get("credito", 0))
        data.append(["SUBTOTAL", f"${float(consolidado['egresos']['gastos_proveedores']['total_monto']):,.0f}",
                     f"${float(consolidado['egresos']['gastos_proveedores']['total_credito']):,.0f}"])
        t = Table(data, colWidths=[1.4 * inch, 0.7 * inch, 0.7 * inch])
        t.setStyle(TableStyle([
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -2), 0.25, colors.grey),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('FONTNAME', (-1, -1), (-1, -1), 'Helvetica-Bold'),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 0.05 * inch))

    # 5.b GASTOS OTROS
    otros_items = consolidado.get("egresos", {}).get("gastos_otros", {}).get("items", [])
    if otros_items:
        elements.append(Paragraph("<b>Gastos Otros</b>", estilo_centro))
        data = [["Concepto", "Monto", "Crédito"]]
        for g in otros_items:
            data.append([g.get("descripcion", "-")[:18], f"${float(g.get('monto', 0)):,.0f}", f"${float(g.get('credito', 0)):,.0f}"])
            total_eg_monto += float(g.get("monto", 0))
            total_eg_credito += float(g.get("credito", 0))
        data.append(["SUBTOTAL", f"${float(consolidado['egresos']['gastos_otros']['total_monto']):,.0f}",
                     f"${float(consolidado['egresos']['gastos_otros']['total_credito']):,.0f}"])
        t = Table(data, colWidths=[1.4 * inch, 0.7 * inch, 0.7 * inch])
        t.setStyle(TableStyle([
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -2), 0.25, colors.grey),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('FONTNAME', (-1, -1), (-1, -1), 'Helvetica-Bold'),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 0.05 * inch))

    # 5.c GASTOS EMPLEADOS
    emp_items = consolidado.get("egresos", {}).get("gastos_empleados", {}).get("items", [])
    if emp_items:
        elements.append(Paragraph("<b>Gastos Empleados</b>", estilo_centro))
        data = [["Concepto", "Monto"]]
        sub_emp = 0
        for g in emp_items:
            data.append([g.get("descripcion", "-")[:22], f"${float(g.get('monto', 0)):,.0f}"])
            sub_emp += float(g.get("monto", 0))
        data.append(["SUBTOTAL", f"${sub_emp:,.0f}"])
        t = Table(data, colWidths=[1.8 * inch, 1 * inch])
        t.setStyle(TableStyle([
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -2), 0.25, colors.grey),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('FONTNAME', (-1, -1), (-1, -1), 'Helvetica-Bold'),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 0.05 * inch))

    # ---------- TOTAL EGRESOS ----------
    elements.append(Paragraph("-" * 30, estilo_centro))
    elements.append(Paragraph(f"<b>TOTAL EGRESOS:</b> ${total_eg_monto:,.0f}", estilo_derecha))
    elements.append(Paragraph(f"<b>TOTAL CRÉDITOS:</b> ${total_eg_credito:,.0f}", estilo_derecha))
    elements.append(Paragraph("-" * 30, estilo_centro))
    elements.append(Spacer(1, 0.1 * inch))

    # ---------- 6. PRODUCTOS ALIMENTADOS ----------
    alim_items = consolidado.get("alimentar_productos", {}).get("items", [])
    if alim_items:
        elements.append(Paragraph("<b>PRODUCTOS ALIMENTADOS</b>", estizo_titulo))
        data = [["Producto", "Cant"]]
        for a in alim_items:
            data.append([a.get("producto", "-")[:20], str(a.get("quantity", 0))])
        t = Table(data, colWidths=[2 * inch, 0.8 * inch])
        t.setStyle(TableStyle([
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.25, colors.grey),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 0.1 * inch))

    # ---------- 7. PRODUCTOS COMPRADOS (DETALLE) ----------
    prov_det_items = consolidado.get("gastos_proveedores_detallado", {}).get("items", [])
    if prov_det_items:
        elements.append(Paragraph("<b>PRODUCTOS COMPRADOS</b>", estizo_titulo))
        data = [["Producto", "Cant"]]
        for g in prov_det_items:
            data.append([g.get("product_description", "-")[:20], str(g.get("quantity", 0))])
        t = Table(data, colWidths=[2 * inch, 0.8 * inch])
        t.setStyle(TableStyle([
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.25, colors.grey),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 0.1 * inch))

    # ---------- RESUMEN FINAL ----------
    total_ingresos = (
        total_patio +
        total_cm +
        total_hab
    )
    total_egresos = total_eg_monto
    sub_total     = total_ingresos - total_egresos
    efectivo_caja  = cuadre_manual 

    elements.append(Paragraph("-" * 40, estilo_centro))
    elements.append(Paragraph(f"<b>TOTAL INGRESOS:</b> ${total_ingresos:,.0f}", estilo_derecha))
    elements.append(Paragraph(f"<b>TOTAL EGRESOS:</b> ${total_egresos:,.0f}", estilo_derecha))
    elements.append(Paragraph(f"<b>SUB-TOTAL:</b> ${sub_total:,.0f}", estilo_derecha))
    elements.append(Paragraph(f"<b>EFECTIVO EN CAJA:</b> ${efectivo_caja:,.0f}", estilo_derecha))
    elements.append(Paragraph("-" * 40, estilo_centro))
    elements.append(Spacer(1, 0.2 * inch))
    elements.append(Paragraph("-- Fin del arqueo --", estilo_centro))

    doc.build(elements)
    buffer.seek(0)
    return buffer

def enviar_consolidado_por_email(destinatarios: list[str], arqueo_id: int, mensaje: str, pdf_buffer: BytesIO):
    try:
        msg = MIMEMultipart()
        msg['From'] = "Sistema de Arqueos <atencioa@gmail.com>"
        msg['To'] = ', '.join(destinatarios)
        msg['Subject'] = f"Consolidado de Arqueo Nº {arqueo_id}"

        body = f"""
        <html>
            <body>
                <h2>Consolidado de Arqueo Nº {arqueo_id}</h2>
                <p>{mensaje}</p>
                <p>Adjunto encontrarás el consolidado en formato PDF.</p>
                <br>
                <p style="color: #666; font-size: 12px;">Este es un correo automático, por favor no responder.</p>
            </body>
        </html>
        """
        msg.attach(MIMEText(body, 'html'))

        pdf_attachment = MIMEApplication(pdf_buffer.read(), _subtype='pdf')
        pdf_attachment.add_header('Content-Disposition', 'attachment', filename=f"consolidado_arqueo_{arqueo_id}.pdf")
        msg.attach(pdf_attachment)

        server = smtplib.SMTP("smtp.gmail.com", 587)
        server.starttls()
        server.login("atencioa@gmail.com", "nlxvagvhctfnxdxr")
        server.send_message(msg)
        server.quit()
        return True
    except Exception as e:
        print(f"Error al enviar email: {e}")
        return False

# ✅ Nombre de función único
@router.put("", response_model=ArqueoResponse, operation_id="put_arqueo_actual")
def actualizar_arqueo_actual(arqueo: ArqueoUpdate, db: DbSession, current_user: CurrentUser):
    """
    Actualizar el número de arqueo actual
    """
    service = ArqueoService(db)
    return service.update(arqueo)

# ✅ Nombre de función único
@router.get("", response_model=ArqueoResponse, operation_id="get_arqueo_cierre_actual")
def obtener_ultimo_arqueo_cierre(db: DbSession, current_user: CurrentUser):
    """
    Obtener el número de arqueo actual
    """
    service = ArqueoService(db)
    arqueo = service.get_current()
    if not arqueo:
        return {"numero": 0}
    return arqueo

@router.get("/activo", operation_id="get_arqueo_activo")
def obtener_arqueo_activo(db: DbSession, current_user: CurrentUser):
    """
    Obtener el numero de arqueo activo en formato usado por el frontend.
    """
    service = ArqueoService(db)
    arqueo = service.get_current()
    return {"numero_arqueo": int(arqueo.numero) if arqueo else 0}

# ✅ Nombre de función único
@router.get("/total-caja", response_model=float)
def calcular_total_caja_por_arqueo(
    arqueo_id: int = Query(..., alias="arqueo"),
    db: DbSession = None
):
    """
    Devuelve la suma de venta.total + patio.total para un arqueo dado.
    """
    return ArqueoService(db).get_total_caja(arqueo_id)

@router.get("/consolidado", operation_id="get_consolidado_arqueo")
def obtener_consolidado_arqueo(
    arqueo_id: int = Query(..., alias="arqueo"),
    db: DbSession = None
):
    """
    Devuelve un consolidado de ingresos y egresos por número de arqueo.
    """
    return ArqueoService(db).get_consolidado(arqueo_id)

@router.post("/enviar-consolidado-email", response_model=EmailEnviadoResponse)
def enviar_consolidado_email(
    request: EnviarConsolidadoEmailRequest,
    background_tasks: BackgroundTasks,
    db: DbSession = None,
    current_user: CurrentUser = None
):
    """
    Envía el consolidado de un arqueo por correo electrónico en PDF
    """
    consolidado = ArqueoService(db).get_consolidado(request.arqueo_id)
    pdf_buffer = generar_pdf_consolidado(consolidado, db, request.cuadre_manual)

    background_tasks.add_task(
        enviar_consolidado_por_email,
        request.destinatarios,
        request.arqueo_id,
        request.mensaje,
        pdf_buffer
    )

    return EmailEnviadoResponse(success=True, message="Correo enviado correctamente")
