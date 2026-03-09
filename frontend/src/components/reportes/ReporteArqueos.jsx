import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, Download, FileDown, Mail, Clock, X, Check, Send, Printer } from 'lucide-react';
import ArqueoService from '../../services/ArqueoService';
import { usePermisos } from '../../hooks/usePermisos';


const ReporteArqueos = () => {
  const permisos = usePermisos('reporte_arqueo');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');

  const [arqueos, setArqueos] = useState([]);
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [reporteGenerado, setReporteGenerado] = useState(false);
  const [mostrarModalEmail, setMostrarModalEmail] = useState(false);
  const [mostrarModalProgramar, setMostrarModalProgramar] = useState(false);
  const [mostrarModalEmailConsolidado, setMostrarModalEmailConsolidado] = useState(false);
  const [arqueoSeleccionado, setArqueoSeleccionado] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    const hoy = new Date();
    const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    setFechaDesde(primerDia.toISOString().split('T')[0]);
    setFechaHasta(hoy.toISOString().split('T')[0]);
  }, []);

  const generarReporte = async () => {
    if (!fechaDesde || !fechaHasta) {
      alert('Por favor selecciona ambas fechas');
      return;
    }

    const res = await ArqueoService.getArqueosPorRango(fechaDesde, fechaHasta);
    if (res.success) {
      setArqueos(res.data);
      setTotalItems(res.data.length);
      setReporteGenerado(true);
      setCurrentPage(1);
    } else {
      alert('Error al generar reporte: ' + res.error);
    }
  };

  const imprimirConsolidado = async (numArqueo, cuadreManual) => {
    const res = await ArqueoService.getConsolidado(numArqueo);
    if (!res.success) {
      alert('Error al obtener consolidado: ' + res.error);
      return;
    }

    const consolidado = res.data;
    consolidado.cuadre_manual = cuadreManual;
    const printWindow = window.open('', '_blank');
    
    const contenidoHTML = generarHTMLFactura(consolidado);
    
    printWindow.document.write(contenidoHTML);
    printWindow.document.close();
    
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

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

    if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver reporte arqueo.</p>
        </div>
      </div>
    );
  }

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
            font-family: Arial, sans-serif;    /* CAMBIADO de 'Courier New' a 'Arial' */
            font-size: 12px;                   /* Mantenemos el tamaño aumentado */
            line-height: 1.4;
            width: 80mm;
            padding: 5mm;
            background: white;
          }
          
          .header {
            text-align: center;
            border-bottom: 1px dashed #000;
            padding-bottom: 5px;
            margin-bottom: 8px;
          }
          
          .header h2 {
            font-size: 14px;
            margin-bottom: 2px;
          }
          
          .header p {
            font-size: 10px;
            margin: 1px 0;
          }
          
          .section {
            margin-bottom: 8px;
            border-bottom: 1px dashed #000;
            padding-bottom: 5px;
          }
          
          .section-title {
            font-weight: bold;
            text-decoration: underline;
            margin-bottom: 3px;
            font-size: 12px;
          }
          
          .row {
            display: flex;
            justify-content: space-between;
            margin: 2px 0;
            font-size: 11px;
          }
          
          .row-item {
            display: flex;
            justify-content: space-between;
            padding-left: 5px;
            font-size: 11px;
          }
          
          .total-row {
            font-weight: bold;
            border-top: 1px solid #000;
            padding-top: 3px;
            margin-top: 3px;
          }
          
          .grand-total {
            font-size: 13px;
            font-weight: bold;
            text-align: center;
            margin-top: 5px;
            padding: 5px;
            border: 2px solid #000;
          }
          
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
            margin-top: 3px;
          }
          
          table td {
            padding: 1px 2px;
          }
          
          .text-right {
            text-align: right;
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
              <span>Hab ${h.habitacion} - ${h.duration_minutes}min</span>
              <span>$${h.total.toLocaleString()}</span>
            </div>
          `).join('') || '<div class="row-item"><span>Sin ventas</span></div>'}
          <div class="row total-row">
            <span>Total Habitaciones:</span>
            <span>$${totalVentas.toLocaleString()}</span>
          </div>
        </div>

        ${totalProductos > 0 ? `
        <div class="section">
          <div class="section-title">PRODUCTOS VENDIDOS</div>
          ${data.ingresos?.ventas?.productos?.map(p => `
            <div class="row-item">
              <span>${p.product_description} x${p.quantity}</span>
              <span>$${p.subtotal.toLocaleString()}</span>
            </div>
          `).join('') || ''}
          <div class="row total-row">
            <span>Total Productos:</span>
            <span>$${totalProductos.toLocaleString()}</span>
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
            <span>$${totalIngresos.toLocaleString()}</span>
          </div>
          <div class="row">
            <span>TOTAL EGRESOS:</span>
            <span>$${totalEgresos.toLocaleString()}</span>
          </div>
          <div class="row total-row">
            <span>SUB TOTAL:</span>
            <span>$${subTotals.toLocaleString()}</span>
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
  };

  const abrirModalEmailConsolidado = (arqueo) => {
    setArqueoSeleccionado(arqueo);
    setMostrarModalEmailConsolidado(true);
  };

  const enviarConsolidadoPorEmail = async (email) => {
    if (!arqueoSeleccionado) return;
    
    const result = await ArqueoService.enviarConsolidadoPorEmail(arqueoSeleccionado.arqueo, arqueoSeleccionado.cuadre_manual, email);
    
    if (result.success) {
      alert('Email enviado correctamente');
      setMostrarModalEmailConsolidado(false);
      setArqueoSeleccionado(null);
    } else {
      alert('Error al enviar email: ' + result.error);
    }
  };

  const exportar = async (formato) => {
    const result = await ArqueoService.exportar(formato, fechaDesde, fechaHasta);
    if (!result.success) {
      alert('Error al exportar: ' + result.error);
    }
  };

  const enviarPorEmail = async (destinatarios, mensaje) => {
    const result = await ArqueoService.enviarEmail(
      destinatarios,
      mensaje,
      fechaDesde,
      fechaHasta
    );

    if (result.success) {
      alert('Email enviado correctamente');
      setMostrarModalEmail(false);
    } else {
      alert('Error al enviar email: ' + result.error);
    }
  };

  const programarReporte = async (frecuencia, emails, hora) => {
    const result = await ArqueoService.programarReporte(
      frecuencia,
      emails,
      hora
    );

    if (result.success) {
      alert('Reporte programado correctamente');
      setMostrarModalProgramar(false);
    } else {
      alert('Error al programar reporte: ' + result.error);
    }
  };

  const calcularEstadisticas = () => {
    const totalApertura = arqueos.reduce((sum, a) => sum + parseFloat(a.ingreso_caja || 0), 0);
    const totalVentas = arqueos.reduce((sum, a) => sum + parseFloat(a.ventas || 0), 0);
    const totalPatio = arqueos.reduce((sum, a) => sum + parseFloat(a.patio || 0), 0);
    const totalGastos = arqueos.reduce((sum, a) => sum + parseFloat(a.egreso_total || 0), 0);
    const totalCreditos = arqueos.reduce((sum, a) => sum + parseFloat(a.creditos || 0), 0);
    const totalSubTotal = arqueos.reduce((sum, a) => sum + parseFloat(a.sub_total || 0), 0);
    const totalDebito = arqueos.reduce((sum, a) => sum + parseFloat(a.cuadre_manual || 0), 0);
    const cantidadRegistros = arqueos.length;
    const cantidadDescuadres = arqueos.filter(a => a.descuadre === 1).length;
    
    return { 
      totalApertura,
      totalVentas,
      totalPatio,
      totalGastos,
      totalCreditos,
      totalSubTotal,
      totalDebito,
      cantidadRegistros,
      cantidadDescuadres
    };
  };

  const estadisticas = calcularEstadisticas();

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = arqueos.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(parseInt(e.target.value));
    setCurrentPage(1);
  };

  return (
    <div className="h-full flex flex-col bg-white p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Reporte de Arqueos</h1>
        <p className="text-gray-600">Consulta y exportación de arqueos de caja por rango de fechas</p>
      </div>

      <div className="border-2 border-gray-200 rounded-lg p-4 mb-6 bg-gray-50">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
          <div>
            <label className="block text-sm font-semibold mb-1 text-gray-700">Fecha Inicio</label>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-gray-700">Fecha Fin</label>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-center gap-3">
          {puedeEditar && (
            <button
              onClick={generarReporte}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 font-semibold"
            >
              <FileText className="w-4 h-4" /> Generar Reporte
            </button>
          )}
        </div>
      </div>

      {reporteGenerado && (
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            onClick={() => exportar('csv')}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 font-semibold text-sm"
          >
            <Download className="w-4 h-4" /> Exportar CSV
          </button>
          <button
            onClick={() => exportar('excel')}
            className="px-4 py-2 bg-green-700 text-white rounded-lg hover:bg-green-800 flex items-center gap-2 font-semibold text-sm"
          >
            <Download className="w-4 h-4" /> Exportar Excel
          </button>
          <button
            onClick={() => exportar('pdf')}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2 font-semibold text-sm"
          >
            <FileDown className="w-4 h-4" /> Exportar PDF
          </button>
          <button
            onClick={() => setMostrarModalEmail(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 font-semibold text-sm"
          >
            <Mail className="w-4 h-4" /> Enviar por Email
          </button>
          <button
            onClick={() => setMostrarModalProgramar(true)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2 font-semibold text-sm"
          >
            <Clock className="w-4 h-4" /> Programar Reporte
          </button>
        </div>
      )}

      {reporteGenerado && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-3">
              <div className="text-xs text-blue-600 font-semibold mb-1">Total Arqueos</div>
              <div className="text-2xl font-bold text-blue-700">{estadisticas.cantidadRegistros}</div>
              <div className="text-xs text-blue-600 mt-1">Descuadres: {estadisticas.cantidadDescuadres}</div>
            </div>
            <div className="bg-green-50 border-2 border-green-200 rounded-lg p-3">
              <div className="text-xs text-green-600 font-semibold mb-1">Total Ventas</div>
              <div className="text-xl font-bold text-green-700">${estadisticas.totalVentas.toFixed(2)}</div>
            </div>
            <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-3">
              <div className="text-xs text-purple-600 font-semibold mb-1">Total Créditos</div>
              <div className="text-xl font-bold text-purple-700">${estadisticas.totalCreditos.toFixed(2)}</div>
            </div>
            <div className="bg-red-50 border-2 border-red-200 rounded-lg p-3">
              <div className="text-xs text-red-600 font-semibold mb-1">Total Gastos</div>
              <div className="text-xl font-bold text-red-700">${estadisticas.totalGastos.toFixed(2)}</div>
            </div>
            <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-3">
              <div className="text-xs text-amber-600 font-semibold mb-1">Sub Total</div>
              <div className="text-xl font-bold text-amber-700">${estadisticas.totalSubTotal.toFixed(2)}</div>
            </div>
          </div>

          <div className="flex-1 overflow-auto border rounded-lg">
            <table className="w-full">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-700 border-b">Nº Arqueo</th>
                  <th className="px-3 py-3 text-center text-sm font-semibold text-gray-700 border-b">Acciones</th>
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-700 border-b">Fecha</th>
                  <th className="px-3 py-3 text-right text-sm font-semibold text-gray-700 border-b">Apertura</th>
                  <th className="px-3 py-3 text-right text-sm font-semibold text-gray-700 border-b">Ventas</th>
                  <th className="px-3 py-3 text-right text-sm font-semibold text-gray-700 border-b">Patio</th>
                  <th className="px-3 py-3 text-right text-sm font-semibold text-gray-700 border-b">Gastos</th>
                  <th className="px-3 py-3 text-right text-sm font-semibold text-gray-700 border-b">Créditos</th>
                  <th className="px-3 py-3 text-right text-sm font-semibold text-gray-700 border-b">Sub Total</th>
                  <th className="px-3 py-3 text-right text-sm font-semibold text-gray-700 border-b">Débito</th>
                  <th className="px-3 py-3 text-center text-sm font-semibold text-gray-700 border-b">Estado</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.length === 0 ? (
                  <tr>
                    <td colSpan="11" className="px-4 py-8 text-center text-gray-500">
                      No se encontraron arqueos en el rango seleccionado
                    </td>
                  </tr>
                ) : (
                  currentItems.map((a) => (
                    <tr key={a.id} className="border-b hover:bg-gray-50">
                      <td className="px-3 py-3 text-sm font-mono">{a.arqueo}</td>
                      <td className="px-3 py-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => abrirModalEmailConsolidado(a)}
                            className="p-1.5 hover:bg-blue-100 rounded transition-colors"
                            title="Enviar por correo"
                          >
                            <Send className="w-4 h-4 text-blue-600" />
                          </button>
                          <button
                            onClick={() => imprimirConsolidado(a.arqueo, a.cuadre_manual)}
                            className="p-1.5 hover:bg-gray-200 rounded transition-colors"
                            title="Imprimir"
                          >
                            <Printer className="w-4 h-4 text-gray-700" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-sm">{new Date(a.fecha_creacion).toLocaleDateString()}</td>
                      <td className="px-3 py-3 text-sm text-right">${parseFloat(a.ingreso_caja || 0).toFixed(2)}</td>
                      <td className="px-3 py-3 text-sm text-right">${parseFloat(a.ventas || 0).toFixed(2)}</td>
                      <td className="px-3 py-3 text-sm text-right">${parseFloat(a.patio || 0).toFixed(2)}</td>
                      <td className="px-3 py-3 text-sm text-right">${parseFloat(a.egreso_total || 0).toFixed(2)}</td>
                      <td className="px-3 py-3 text-sm text-right">${parseFloat(a.creditos || 0).toFixed(2)}</td>
                      <td className="px-3 py-3 text-sm text-right font-semibold">${parseFloat(a.sub_total || 0).toFixed(2)}</td>
                      <td className="px-3 py-3 text-sm text-right">${parseFloat(a.cuadre_manual || 0).toFixed(2)}</td>
                      <td className="px-3 py-3 text-center">
                        {a.descuadre === 1 ? (
                          <X className="w-5 h-5 text-red-600 mx-auto" />
                        ) : (
                          <Check className="w-5 h-5 text-blue-600 mx-auto" />
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {currentItems.length > 0 && (
                <tfoot className="bg-gray-100 font-bold sticky bottom-0">
                  <tr>
                    <td colSpan="3" className="px-3 py-3 text-sm text-right border-t-2">TOTALES:</td>
                    <td className="px-3 py-3 text-sm text-right border-t-2">${estadisticas.totalApertura.toFixed(2)}</td>
                    <td className="px-3 py-3 text-sm text-right border-t-2">${estadisticas.totalVentas.toFixed(2)}</td>
                    <td className="px-3 py-3 text-sm text-right border-t-2">${estadisticas.totalPatio.toFixed(2)}</td>
                    <td className="px-3 py-3 text-sm text-right border-t-2">${estadisticas.totalGastos.toFixed(2)}</td>
                    <td className="px-3 py-3 text-sm text-right border-t-2">${estadisticas.totalCreditos.toFixed(2)}</td>
                    <td className="px-3 py-3 text-sm text-right border-t-2">${estadisticas.totalSubTotal.toFixed(2)}</td>
                    <td className="px-3 py-3 text-sm text-right border-t-2">${estadisticas.totalDebito.toFixed(2)}</td>
                    <td className="px-3 py-3 border-t-2"></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Mostrar</span>
              <select
                value={itemsPerPage}
                onChange={handleItemsPerPageChange}
                className="px-3 py-1 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              <span className="text-sm text-gray-600">
                registros (Total: {totalItems})
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              
              <span className="text-sm text-gray-600">
                Página {currentPage} de {totalPages || 1}
              </span>
              
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages || totalPages === 0}
                className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </>
      )}

      {mostrarModalEmail && (
        <ModalEnviarEmail
          onClose={() => setMostrarModalEmail(false)}
          onEnviar={enviarPorEmail}
          periodo={`${fechaDesde || 'inicio'} a ${fechaHasta || 'hoy'}`}
        />
      )}

      {mostrarModalProgramar && (
        <ModalProgramarReporte
          onClose={() => setMostrarModalProgramar(false)}
          onProgramar={programarReporte}
        />
      )}

      {mostrarModalEmailConsolidado && (
        <ModalEnviarEmailConsolidado
          onClose={() => {
            setMostrarModalEmailConsolidado(false);
            setArqueoSeleccionado(null);
          }}
          onEnviar={enviarConsolidadoPorEmail}
          arqueo={arqueoSeleccionado}
        />
      )}
    </div>
  );
};

const ModalEnviarEmail = ({ onClose, onEnviar, periodo }) => {
  const [emails, setEmails] = useState('');
  const [mensaje, setMensaje] = useState('');

  const handleEnviar = () => {
    if (!emails.trim()) {
      alert('Por favor ingresa al menos un email');
      return;
    }
    const listaEmails = emails.split(',').map(e => e.trim()).filter(e => e);
    onEnviar(listaEmails, mensaje);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Enviar Reporte por Email</h3>
        
        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Período del reporte
          </label>
          <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">{periodo}</p>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Destinatarios (separados por coma)
          </label>
          <input
            type="text"
            value={emails}
            onChange={(e) => setEmails(e.target.value)}
            placeholder="email1@ejemplo.com, email2@ejemplo.com"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Mensaje (opcional)
          </label>
          <textarea
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            placeholder="Mensaje adicional para el email..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            rows="3"
          />
        </div>

        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
          >
            Cancelar
          </button>
          <button
            onClick={handleEnviar}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Mail className="w-4 h-4" /> Enviar
          </button>
        </div>
      </div>
    </div>
  );
};

const ModalEnviarEmailConsolidado = ({ onClose, onEnviar, arqueo }) => {
  const [email, setEmail] = useState('');

  const handleEnviar = () => {
    if (!email.trim()) {
      alert('Por favor ingresa un email');
      return;
    }
    onEnviar(email.trim());
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Enviar Consolidado por Email</h3>
        
        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Arqueo
          </label>
          <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">{arqueo?.arqueo}</p>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Email destinatario
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@ejemplo.com"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
          <p className="text-xs text-blue-700">
            Se enviará el consolidado detallado del arqueo en formato PDF
          </p>
        </div>

        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
          >
            Cancelar
          </button>
          <button
            onClick={handleEnviar}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Send className="w-4 h-4" /> Enviar
          </button>
        </div>
      </div>
    </div>
  );
};

const ModalProgramarReporte = ({ onClose, onProgramar }) => {
  const [frecuencia, setFrecuencia] = useState('semanal');
  const [emails, setEmails] = useState('');
  const [hora, setHora] = useState('08:00');

  const handleProgramar = () => {
    if (!emails.trim()) {
      alert('Por favor ingresa al menos un email');
      return;
    }
    const listaEmails = emails.split(',').map(e => e.trim()).filter(e => e);
    onProgramar(frecuencia, listaEmails, hora);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Programar Reporte Automático</h3>
        
        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Frecuencia
          </label>
          <select
            value={frecuencia}
            onChange={(e) => setFrecuencia(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          >
            <option value="diario">Diario</option>
            <option value="semanal">Semanal (cada lunes)</option>
            <option value="quincenal">Quincenal (días 1 y 15)</option>
            <option value="mensual">Mensual (día 1)</option>
          </select>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Hora de envío
          </label>
          <input
            type="time"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Destinatarios (separados por coma)
          </label>
          <input
            type="text"
            value={emails}
            onChange={(e) => setEmails(e.target.value)}
            placeholder="email1@ejemplo.com, email2@ejemplo.com"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
          <p className="text-xs text-blue-700">
            <strong>Nota:</strong> El reporte se enviará automáticamente con el rango de fechas relativo a la frecuencia seleccionada.
          </p>
        </div>

        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
          >
            Cancelar
          </button>
          <button
            onClick={handleProgramar}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
          >
            <Clock className="w-4 h-4" /> Programar
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReporteArqueos;