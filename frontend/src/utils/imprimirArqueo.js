import ArqueoService from '../services/ArqueoService';

/*  mismo código que ya tienes en ReporteArqueos.jsx  */
const generarHTMLFactura = (data) => {
    const totalVentas = data.ingresos?.ventas?.habitaciones?.reduce((sum, h) => sum + (h.total || 0), 0) || 0;
    const totalProductos = data.ingresos?.ventas?.productos?.reduce((sum, p) => sum + (p.subtotal || 0), 0) || 0;
    const totalPatio = data.ingresos?.patio?.total_general || 0;
    const totalCajaMenor = data.ingresos?.caja_menor?.total_general || 0;
    
    const totalGastosProveedores = data.egresos?.gastos_proveedores?.total_monto || 0;
    const totalCreditoProveedores = data.egresos?.gastos_proveedores?.total_credito || 0;
    const totalGastosOtros = data.egresos?.gastos_otros?.total_monto || 0;
    const totalCreditoOtros = data.egresos?.gastos_otros?.total_credito || 0;
    const totalGastosEmpleados = data.egresos?.gastos_empleados?.total || 0;
    
    const totalEgresos = totalGastosProveedores + totalGastosOtros + totalGastosEmpleados;
    const totalCreditos = totalCreditoProveedores + totalCreditoOtros;
    
    const totalIngresos = totalVentas + totalPatio + totalCajaMenor;
    const subTotals = totalIngresos - totalEgresos;
    const efectivo = parseFloat(data.cuadre_manual || 0);

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Arqueo ${data.arqueo_id}</title>
        <style>
          @media print {
            @page { 
              size: 80mm auto;
              margin: 0;
            }
            body {
              margin: 0;
              padding: 0;
            }
          }
          
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: Arial, sans-serif;
            font-size: 13px;                    /* AUMENTADO de 12px a 13px */
            line-height: 1.6;                   /* AUMENTADO de 1.4 a 1.6 */
            width: 80mm;
            padding: 8mm 5mm;                   /* AUMENTADO padding vertical */
            background: white;
          }
          
          .header {
            text-align: center;
            border-bottom: 2px solid #000;      /* Más grueso */
            padding-bottom: 8px;                /* Más espacio */
            margin-bottom: 12px;                /* Más espacio */
          }
          
          .header h2 {
            font-size: 16px;                    /* AUMENTADO de 14px a 16px */
            margin-bottom: 4px;
            font-weight: bold;
          }
          
          .header p {
            font-size: 11px;                    /* AUMENTADO de 10px a 11px */
            margin: 2px 0;
          }
          
          .section {
            margin-bottom: 12px;                /* Más espacio entre secciones */
            border-bottom: 1px dashed #000;
            padding-bottom: 8px;
          }
          
          .section-title {
            font-weight: bold;
            text-decoration: underline;
            margin-bottom: 6px;                 /* Más espacio */
            font-size: 13px;                    /* Mantenemos 13px */
            text-transform: uppercase;          /* NUEVO: mayúsculas */
          }
          
          .row {
            display: flex;
            justify-content: space-between;
            margin: 4px 0;                      /* Más espacio vertical */
            font-size: 12px;                    /* AUMENTADO de 11px a 12px */
            padding: 1px 0;                     /* NUEVO: pequeño padding */
          }
          
          .row-item {
            display: flex;
            justify-content: space-between;
            padding-left: 8px;                  /* Más indentación */
            font-size: 12px;                    /* AUMENTADO de 11px a 12px */
            margin: 3px 0;                      /* Más espacio */
          }
          
          .total-row {
            font-weight: bold;
            border-top: 2px solid #000;         /* Más grueso */
            padding-top: 6px;                   /* Más espacio */
            margin-top: 6px;                    /* Más espacio */
            font-size: 13px;                    /* AUMENTADO */
          }
          
          .grand-total {
            font-size: 15px;                    /* AUMENTADO de 13px a 15px */
            font-weight: bold;
            text-align: center;
            margin-top: 10px;                   /* Más espacio */
            padding: 8px;                       /* Más padding */
            border: 3px solid #000;             /* Más grueso */
            background-color: #f8f9fa;          /* NUEVO: fondo gris claro */
          }
          
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11px;                    /* AUMENTADO de 10px a 11px */
            margin-top: 6px;                    /* Más espacio */
          }
          
          table td {
            padding: 2px 3px;                   /* Más padding */
          }
          
          .text-right {
            text-align: right;
          }
          
          /* NUEVO: clase para montos en negrita */
          .amount {
            font-weight: bold;
          }
          
          /* NUEVO: mejor separación para items */
          .item-description {
            flex: 1;
            text-align: left;
          }
          
          .item-amount {
            text-align: right;
            min-width: 60px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>REPORTE ARQUEO</h2>
          <p>Arqueo #${data.arqueo_id}</p>
          <p>${new Date().toLocaleString('es-CO')}</p>
        </div>

        <div class="section">
          <div class="section-title">VENTAS HABITACIONES</div>
          ${data.ingresos?.ventas?.habitaciones?.map(h => `
            <div class="row-item">
              <span class="item-description">Hab ${h.habitacion} - ${h.duration_minutes}min</span>
              <span class="item-amount amount">$${h.total.toLocaleString()}</span>
            </div>
          `).join('') || '<div class="row-item"><span>Sin ventas</span></div>'}
          <div class="row total-row">
            <span>Total Habitaciones:</span>
            <span class="amount">$${totalVentas.toLocaleString()}</span>
          </div>
        </div>

        ${totalProductos > 0 ? `
        <div class="section">
          <div class="section-title">PRODUCTOS VENDIDOS</div>
          ${data.ingresos?.ventas?.productos?.map(p => `
            <div class="row-item">
              <span class="item-description">${p.product_description} x${p.quantity}</span>
              <span class="item-amount amount">$${p.subtotal.toLocaleString()}</span>
            </div>
          `).join('') || ''}
          <div class="row total-row">
            <span>Total Productos:</span>
            <span class="amount">$${totalProductos.toLocaleString()}</span>
          </div>
        </div>
        ` : ''}

        ${totalPatio > 0 ? `
        <div class="section">
          <div class="section-title">VENTAS PATIO</div>
          ${data.ingresos?.patio?.productos?.map(p => `
            <div class="row-item">
              <span>${p.producto} x${p.total_cantidad}</span>
              <span>$${p.total_venta.toLocaleString()}</span>
            </div>
          `).join('') || ''}
          <div class="row total-row">
            <span>Total Patio:</span>
            <span>$${totalPatio.toLocaleString()}</span>
          </div>
        </div>
        ` : ''}

        ${totalCajaMenor > 0 ? `
        <div class="section">
          <div class="section-title">CAJA MENOR</div>
          ${data.ingresos?.caja_menor?.items?.map(item => `
            <div class="row-item">
              <span>${item.descripcion}</span>
              <span>$${item.monto.toLocaleString()}</span>
            </div>
          `).join('') || ''}
          <div class="row total-row">
            <span>Total Caja Menor:</span>
            <span>$${totalCajaMenor.toLocaleString()}</span>
          </div>
        </div>
        ` : ''}

        <div class="section">
          ${data.egresos?.gastos_proveedores_detallado?.items?.length > 0 ? `
        <div class="section">
          <div class="section-title">COMPRAS PROVEEDORES</div>
          ${data.egresos.gastos_proveedores_detallado.items.map(p => `
            <div class="row-item">
              <span>${p.product_description} x${p.quantity}</span>
            </div>
          `).join('')}
          ${data.egresos?.gastos_proveedores?.items?.map(f => `
            <div class="row-item" style="margin-top: 5px;">
              <span>Factura ${f.factura}</span>
            </div>
            <div class="row-item" style="padding-left: 10px;">
              <span>Efectivo</span>
              <span>$${f.monto.toLocaleString()}</span>
            </div>
            <div class="row-item" style="padding-left: 10px;">
              <span>Crédito</span>
              <span>$${f.credito.toLocaleString()}</span>
            </div>
          `).join('')}
          <div class="row total-row">
            <span>Total Efectivo:</span>
            <span>$${totalGastosProveedores.toLocaleString()}</span>
          </div>
          ${totalCreditoProveedores > 0 ? `
          <div class="row">
            <span>Total Crédito:</span>
            <span>$${totalCreditoProveedores.toLocaleString()}</span>
          </div>
          ` : ''}
        </div>
        ` : ''}

        ${data.egresos?.gastos_otros?.items?.length > 0 ? `
          <div class="section">
            <div class="section-title">OTROS GASTOS</div>
            ${data.egresos.gastos_otros.items.map(g => `
              <div class="row-item">
                <span>${g.descripcion}</span>
              </div>
              <div class="row-item" style="padding-left: 10px;">
                <span>Efectivo</span>
                <span>$${g.monto.toLocaleString()}</span>
              </div>
              <div class="row-item" style="padding-left: 10px;">
                <span>Crédito</span>
                <span>$${g.credito.toLocaleString()}</span>
              </div>
            `).join('')}
            <div class="row total-row">
              <span>Total Efectivo:</span>
              <span>$${totalGastosOtros.toLocaleString()}</span>
            </div>
            ${totalCreditoOtros > 0 ? `
            <div class="row">
              <span>Total Crédito:</span>
              <span>$${totalCreditoOtros.toLocaleString()}</span>
            </div>
            ` : ''}
          </div>
          ` : ''}

          ${data.egresos?.gastos_empleados?.items?.length > 0 ? `
          <div class="section">
            <div class="section-title">GASTOS EMPLEADOS</div>
            ${data.egresos.gastos_empleados.items.map(e => `
              <div class="row-item">
                <span>${e.descripcion}</span>
                <span>$${e.monto.toLocaleString()}</span>
              </div>
            `).join('')}
            <div class="row total-row">
              <span>Total:</span>
              <span>$${totalGastosEmpleados.toLocaleString()}</span>
            </div>
          </div>
          ` : ''}
          <div class="row">
            <span>Total Gastos:</span>
            <span>$${totalEgresos.toLocaleString()}</span>
          </div>
          ${totalCreditos > 0 ? `
          <div class="row">
            <span>Total Créditos:</span>
            <span>$${totalCreditos.toLocaleString()}</span>
          </div>
          ` : ''}
        </div>

        <div class="section">
          <div class="row">
            <span>TOTAL INGRESOS:</span>
            <span class="amount">$${totalIngresos.toLocaleString()}</span>
          </div>
          <div class="row">
            <span>TOTAL EGRESOS:</span>
            <span class="amount">$${totalEgresos.toLocaleString()}</span>
          </div>
          <div class="row total-row">
            <span>SUB TOTAL:</span>
            <span class="amount">$${subTotals.toLocaleString()}</span>
          </div>
        </div>

        <div class="grand-total">
          EFECTIVO: $${efectivo.toLocaleString()}
        </div>
        <div class="section"></div>
        ${data.alimentar_productos?.items?.length > 0 ? `
        <div class="section" style="margin-top: 10px;">
          <div class="section-title">PRODUCTOS ALIMENTADOS</div>
          ${data.alimentar_productos.items.map(p => `
            <div class="row-item">
              <span>${p.producto}</span>
              <span>x${p.quantity}</span>
            </div>
          `).join('')}
        </div>
        ` : ''}

        <div style="text-align: center; margin-top: 10px; font-size: 9px;">
          <p>================================</p>
          <p>Fin del arqueo</p>
        </div>
      </body>
      </html>
    `;
  }

/* ---------  función pública  --------- */
export async function imprimirConsolidado(arqueo, cuadreManual) {
  const res = await ArqueoService.getConsolidado(arqueo);
  if (!res.success) {
    alert('Error al obtener consolidado: ' + res.error);
    return;
  }
  const consolidado = res.data;
  consolidado.cuadre_manual = Number(cuadreManual);

  const printWindow = window.open('', '_blank');
  printWindow.document.write(generarHTMLFactura(consolidado));
  printWindow.document.close();
  setTimeout(() => printWindow.print(), 500);
}