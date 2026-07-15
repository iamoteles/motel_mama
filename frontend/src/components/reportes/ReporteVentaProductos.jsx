import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight, FileText, Download, FileDown, Mail, Clock, Shield } from 'lucide-react';
import VentaService from '../../services/VentaService';
import { usePermisos } from '../../hooks/usePermisos';

const ReporteVentaProductos = () => {
  const permisos = usePermisos('reporte_vproductos');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');

  const [productos, setProductos] = useState([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState('');
  const [ventas, setVentas] = useState([]);
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [arqueo, setArqueo] = useState('');
  const [mostrarFiltroArqueo, setMostrarFiltroArqueo] = useState(true);
  const [mostrarFiltroProducto, setMostrarFiltroProducto] = useState(true);
  const [reporteGenerado, setReporteGenerado] = useState(false);
  const [mostrarModalEmail, setMostrarModalEmail] = useState(false);
  const [mostrarModalProgramar, setMostrarModalProgramar] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    const hoy = new Date();
    const hace30Dias = new Date();
    hace30Dias.setDate(hace30Dias.getDate() - 30);
    setFechaDesde(hace30Dias.toISOString().split('T')[0]);
    setFechaHasta(hoy.toISOString().split('T')[0]);
    cargarProductos();
  }, []);

  const cargarProductos = async () => {
    const res = await VentaService.getProductos();
    if (res.success) {
      setProductos(res.data);
    }
  };

  const generarReporte = async () => {
    if (!arqueo && (!fechaDesde || !fechaHasta)) {
      alert('Debe ingresar ambas fechas o un número de arqueo');
      return;
    }

    const filtros = {
      fecha_inicio: arqueo ? null : fechaDesde,
      fecha_fin: arqueo ? null : fechaHasta,
      arqueo: arqueo || null,
      producto_id: productoSeleccionado || null
    };

    const res = await VentaService.getReporteVentaProductos(filtros);
    
    if (res.success) {
      setVentas(res.data);
      setTotalItems(res.data.length);
      setReporteGenerado(true);
      setMostrarFiltroArqueo(false);
      setMostrarFiltroProducto(false);
      setCurrentPage(1);
    } else {
      alert('Error al generar reporte: ' + res.error);
    }
  };

  const exportar = async (formato) => {
    if (ventas.length === 0) {
      alert('No hay datos para exportar');
      return;
    }
    const result = await VentaService.exportarVentaProductos(formato, fechaDesde, fechaHasta, arqueo, productoSeleccionado);
    if (!result.success) {
      alert(`Error al exportar ${formato.toUpperCase()}: ` + result.error);
    }
  };

  const enviarPorEmail = async (destinatarios, mensaje) => {
    const result = await VentaService.enviarEmailVentaProductos(destinatarios, mensaje, fechaDesde, fechaHasta, arqueo, productoSeleccionado);
    if (result.success) {
      alert('Email enviado correctamente');
      setMostrarModalEmail(false);
    } else {
      alert('Error al enviar email: ' + result.error);
    }
  };

  const programarReporte = async (frecuencia, emails, hora) => {
    const result = await VentaService.programarReporteVentaProductos(frecuencia, emails, hora, arqueo, productoSeleccionado);
    if (result.success) {
      alert('Reporte programado correctamente');
      setMostrarModalProgramar(false);
    } else {
      alert('Error al programar reporte: ' + result.error);
    }
  };

  const calcularEstadisticas = () => {
    const totalRegistros = ventas.length;
    const totalCantidadHab = ventas.reduce((sum, r) => sum + (r.cantidad_habitaciones || 0), 0);
    const totalCantidadPatio = ventas.reduce((sum, r) => sum + (r.cantidad_patio || 0), 0);
    const totalCantidad = ventas.reduce((sum, r) => sum + (r.cantidad_total || 0), 0);
    const totalMonto = ventas.reduce((sum, r) => sum + (r.total_venta || 0), 0);
    
    return { 
      totalRegistros, 
      totalCantidadHab,
      totalCantidadPatio,
      totalCantidad,
      totalMonto
    };
  };

  const estadisticas = calcularEstadisticas();
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = ventas.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const handlePageChange = (pageNumber) => setCurrentPage(pageNumber);
  
  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(parseInt(e.target.value));
    setCurrentPage(1);
  };

  const formatearMonto = (monto) => {
    if (!monto) return '$0.00';
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 2 }).format(monto);
  };

  const formatearNumero = (num) => new Intl.NumberFormat('es-CO').format(num || 0);

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver reporte de venta de productos.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Reporte de Venta de Productos</h1>
        <p className="text-gray-600">Consulta de productos vendidos en habitaciones y patio</p>
      </div>

      <div className="border-2 border-gray-200 rounded-lg p-4 mb-6 bg-gray-50">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
          <div>
            <label className="block text-sm font-semibold mb-1 text-gray-700">Fecha Inicio</label>
            <input 
              type="date" 
              value={fechaDesde} 
              onChange={(e) => { 
                setFechaDesde(e.target.value); 
                if (e.target.value) setArqueo(''); 
              }} 
              disabled={!!arqueo} 
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none disabled:bg-gray-200 disabled:cursor-not-allowed" 
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-gray-700">Fecha Fin</label>
            <input 
              type="date" 
              value={fechaHasta} 
              onChange={(e) => { 
                setFechaHasta(e.target.value); 
                if (e.target.value) setArqueo(''); 
              }} 
              disabled={!!arqueo} 
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none disabled:bg-gray-200 disabled:cursor-not-allowed" 
            />
          </div>
        </div>
                {mostrarFiltroArqueo && (
          <div className="mb-3">
            <label className="block text-sm font-semibold mb-1 text-gray-700">Arqueo</label>
            <input 
              type="number" 
              value={arqueo} 
              onChange={(e) => { 
                setArqueo(e.target.value); 
                if (e.target.value) { 
                  setFechaDesde(''); 
                  setFechaHasta(''); 
                } 
              }} 
              placeholder="Nº Arqueo" 
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none" 
            />
            <small className="text-gray-500 text-xs mt-1 block">Si usa arqueo, no use fechas</small>
          </div>
        )}

        {mostrarFiltroProducto && (
          <div className="mb-3">
            <label className="block text-sm font-semibold mb-1 text-gray-700">Producto</label>
            <select 
              value={productoSeleccionado} 
              onChange={(e) => setProductoSeleccionado(e.target.value)} 
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            >
              <option value="">Todos los productos</option>
              {productos.map((prod) => (
                <option key={prod.id} value={prod.id}>{prod.nombre}</option>
              ))}
            </select>
          </div>
        )}

        <div className="flex justify-center gap-3">
          {puedeEditar && (
            <button 
              onClick={generarReporte} 
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 font-semibold"
            >
              <FileText className="w-4 h-4" /> Generar Reporte
            </button>
          )}
          {reporteGenerado && (
            <button 
              onClick={() => { 
                setMostrarFiltroArqueo(!mostrarFiltroArqueo); 
                setMostrarFiltroProducto(!mostrarFiltroProducto); 
              }} 
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center gap-2"
            >
              {mostrarFiltroArqueo ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {reporteGenerado && (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <button 
              onClick={() => exportar('csv')} 
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 font-semibold"
            >
              <Download className="w-4 h-4" /> Exportar CSV
            </button>
            <button 
              onClick={() => exportar('excel')} 
              className="px-4 py-2 bg-green-700 text-white rounded-lg hover:bg-green-800 flex items-center gap-2 font-semibold"
            >
              <Download className="w-4 h-4" /> Exportar Excel
            </button>
            <button 
              onClick={() => exportar('pdf')} 
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2 font-semibold"
            >
              <FileDown className="w-4 h-4" /> Exportar PDF
            </button>
            <button 
              onClick={() => setMostrarModalEmail(true)} 
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 font-semibold"
            >
              <Mail className="w-4 h-4" /> Enviar por Email
            </button>
            <button 
              onClick={() => setMostrarModalProgramar(true)} 
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2 font-semibold"
            >
              <Clock className="w-4 h-4" /> Programar Reporte
            </button>
          </div>

          {/* Cards de estadísticas actualizadas */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
              <div className="text-xs text-blue-600 font-semibold mb-1">Total Productos</div>
              <div className="text-2xl font-bold text-blue-700">{estadisticas.totalRegistros}</div>
            </div>
            <div className="bg-indigo-50 border-2 border-indigo-200 rounded-lg p-4">
              <div className="text-xs text-indigo-600 font-semibold mb-1">Cant. Habitaciones</div>
              <div className="text-2xl font-bold text-indigo-700">{formatearNumero(estadisticas.totalCantidadHab)}</div>
            </div>
            <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-4">
              <div className="text-xs text-orange-600 font-semibold mb-1">Cant. Patio</div>
              <div className="text-2xl font-bold text-orange-700">{formatearNumero(estadisticas.totalCantidadPatio)}</div>
            </div>
            <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
              <div className="text-xs text-green-600 font-semibold mb-1">Total Venta</div>
              <div className="text-2xl font-bold text-green-700">{formatearMonto(estadisticas.totalMonto)}</div>
            </div>
          </div>

          {/* Tabla actualizada con columnas de patio */}
          <div className="flex-1 overflow-auto border rounded-lg">
            <table className="w-full">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-700 border-b">#</th>
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-700 border-b">Código</th>
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-700 border-b">Nombre Producto</th>
                  <th className="px-3 py-3 text-right text-sm font-semibold text-gray-700 border-b bg-indigo-50">Cant. Hab.</th>
                  <th className="px-3 py-3 text-right text-sm font-semibold text-gray-700 border-b bg-orange-50">Cant. Patio</th>
                  <th className="px-3 py-3 text-right text-sm font-semibold text-gray-700 border-b bg-green-50">Cant. Total</th>
                  <th className="px-3 py-3 text-right text-sm font-semibold text-gray-700 border-b">Total Venta</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-gray-500">
                      No se encontraron registros
                    </td>
                  </tr>
                ) : (
                  currentItems.map((registro, index) => (
                    <tr key={registro.product_code} className="border-b hover:bg-gray-50">
                      <td className="px-3 py-3 text-sm">{indexOfFirstItem + index + 1}</td>
                      <td className="px-3 py-3 text-sm">
                        <span className="px-2 py-1 bg-gray-200 text-gray-800 rounded text-xs font-semibold">
                          {registro.product_code}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-sm font-medium">{registro.nombre_producto}</td>
                      <td className="px-3 py-3 text-sm text-right font-semibold text-indigo-700 bg-indigo-50/30">
                        {formatearNumero(registro.cantidad_habitaciones)}
                      </td>
                      <td className="px-3 py-3 text-sm text-right font-semibold text-orange-700 bg-orange-50/30">
                        {formatearNumero(registro.cantidad_patio)}
                      </td>
                                            <td className="px-3 py-3 text-sm text-right font-bold text-green-700 bg-green-50/30">
                        {formatearNumero(registro.cantidad_total)}
                      </td>
                      <td className="px-3 py-3 text-sm text-right font-semibold text-gray-800">
                        {formatearMonto(registro.total_venta)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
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
              <span className="text-sm text-gray-600">registros (Total: {totalItems})</span>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => handlePageChange(currentPage - 1)} 
                disabled={currentPage === 1} 
                className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm text-gray-600">Página {currentPage} de {totalPages || 1}</span>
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
          periodo={arqueo ? `Arqueo ${arqueo}` : `${fechaDesde || 'inicio'} a ${fechaHasta || 'hoy'}`} 
          producto={productoSeleccionado ? productos.find(p => p.id == productoSeleccionado)?.nombre : 'Todos'} 
        />
      )}
      {mostrarModalProgramar && (
        <ModalProgramarReporte 
          onClose={() => setMostrarModalProgramar(false)} 
          onProgramar={programarReporte} 
        />
      )}
    </div>
  );
};

const ModalEnviarEmail = ({ onClose, onEnviar, periodo, producto }) => {
  const [emails, setEmails] = useState('');
  const [mensaje, setMensaje] = useState('');

  const handleEnviar = () => {
    if (!emails.trim()) { 
      alert('Por favor ingresa al menos un email'); 
      return; 
    }
    onEnviar(emails.split(',').map(e => e.trim()).filter(e => e), mensaje);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Enviar Reporte por Email</h3>
        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">Período del reporte</label>
          <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">{periodo}</p>
        </div>
        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">Producto</label>
          <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">{producto}</p>
        </div>
        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">Destinatarios (separados por coma)</label>
          <input 
            type="text" 
            value={emails} 
            onChange={(e) => setEmails(e.target.value)} 
            placeholder="email1@ejemplo.com, email2@ejemplo.com" 
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none" 
          />
        </div>
        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">Mensaje (opcional)</label>
          <textarea 
            value={mensaje} 
            onChange={(e) => setMensaje(e.target.value)} 
            placeholder="Mensaje adicional..." 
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

const ModalProgramarReporte = ({ onClose, onProgramar }) => {
  const [frecuencia, setFrecuencia] = useState('semanal');
  const [emails, setEmails] = useState('');
  const [hora, setHora] = useState('08:00');

  const handleProgramar = () => {
    if (!emails.trim()) { 
      alert('Por favor ingresa al menos un email'); 
      return; 
    }
    onProgramar(frecuencia, emails.split(',').map(e => e.trim()).filter(e => e), hora);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Programar Reporte Automático</h3>
        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">Frecuencia</label>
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
          <label className="block text-sm font-semibold mb-1 text-gray-700">Hora de envío</label>
          <input 
            type="time" 
            value={hora} 
            onChange={(e) => setHora(e.target.value)} 
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none" 
          />
        </div>
        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1 text-gray-700">Destinatarios (separados por coma)</label>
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
            <strong>Nota:</strong> El reporte se enviará automáticamente con los filtros actuales aplicados.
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

export default ReporteVentaProductos;