import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight, FileText, Download, FileDown, Mail, Clock } from 'lucide-react';
import VentaService from '../../services/VentaService';
import { usePermisos } from '../../hooks/usePermisos';

const ReporteHistorialHabitaciones = () => {
  const permisos = usePermisos('reporte_historialh');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');

  const [historial, setHistorial] = useState([]);
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [arqueo, setArqueo] = useState('');
  const [accion, setAccion] = useState('');
  const [mostrarFiltroArqueo, setMostrarFiltroArqueo] = useState(true);
  const [mostrarFiltroAccion, setMostrarFiltroAccion] = useState(true);
  const [reporteGenerado, setReporteGenerado] = useState(false);
  const [mostrarModalEmail, setMostrarModalEmail] = useState(false);
  const [mostrarModalProgramar, setMostrarModalProgramar] = useState(false);

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  // Fechas iniciales
  useEffect(() => {
    const hoy = new Date();
    const hace30Dias = new Date();
    hace30Dias.setDate(hace30Dias.getDate() - 30);
    setFechaDesde(hace30Dias.toISOString().split('T')[0]);
    setFechaHasta(hoy.toISOString().split('T')[0]);
  }, []);

  const generarReporte = async () => {
    // Validación: Si hay arqueo, no se necesitan fechas
    if (!arqueo && (!fechaDesde || !fechaHasta)) {
      alert('Debe ingresar ambas fechas o un número de arqueo');
      return;
    }

    const filtros = {
      fecha_inicio: arqueo ? null : fechaDesde,
      fecha_fin: arqueo ? null : fechaHasta,
      arqueo: arqueo || null,
      accion: accion || null
    };

    const res = await VentaService.getHistorialHabitaciones(filtros);
    
    if (res.success) {
      setHistorial(res.data);
      setTotalItems(res.data.length);
      setReporteGenerado(true);
      setMostrarFiltroArqueo(false);
      setMostrarFiltroAccion(false);
      setCurrentPage(1);
    } else {
      alert('Error al generar reporte: ' + res.error);
    }
  };

  const exportar = async (formato) => {
    if (historial.length === 0) {
      alert('No hay datos para exportar');
      return;
    }

    const result = await VentaService.exportarHistorial(formato, fechaDesde, fechaHasta, arqueo, accion);
    
    if (!result.success) {
      alert(`Error al exportar ${formato.toUpperCase()}: ` + result.error);
    }
  };


  const enviarPorEmail = async (destinatarios, mensaje) => {
    const result = await VentaService.enviarEmailHistorial(
      destinatarios,
      mensaje,
      fechaDesde,
      fechaHasta,
      arqueo,
      accion
    );

    if (result.success) {
      alert('Email enviado correctamente');
      setMostrarModalEmail(false);
    } else {
      alert('Error al enviar email: ' + result.error);
    }
  };

  const programarReporte = async (frecuencia, emails, hora) => {
    const result = await VentaService.programarReporteHistorial(
      frecuencia,
      emails,
      hora,
      arqueo,
      accion
    );

    if (result.success) {
      alert('Reporte programado correctamente');
      setMostrarModalProgramar(false);
    } else {
      alert('Error al programar reporte: ' + result.error);
    }
  };

  // Calcular totales y estadísticas
  const calcularEstadisticas = () => {
    const totalRegistros = historial.length;
    const totalEliminaciones = historial.filter(r => r.accion === 'eliminacion').length;
    const totalFacturaciones = historial.filter(r => r.accion === 'facturacion').length;
    const totalMontoFacturado = historial
      .filter(r => r.accion === 'facturacion')
      .reduce((sum, r) => sum + parseFloat(r.monto_facturado || 0), 0);
    
    return { 
      totalRegistros, 
      totalEliminaciones, 
      totalFacturaciones,
      totalMontoFacturado
    };
  };

  const estadisticas = calcularEstadisticas();

  // Paginación
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = historial.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(parseInt(e.target.value));
    setCurrentPage(1);
  };

  // Formatear funciones
  const formatearHora = (hora) => {
    return hora || '--:--:--';
  };

  const formatearMonto = (monto) => {
    if (!monto) return '$0.00';
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 2
    }).format(monto);
  };

  const formatearFecha = (fecha) => {
    const date = new Date(fecha);
    return date.toLocaleDateString('es-CO') + ' ' + date.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  };

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver reporte historial habitaciones.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Historial de Habitaciones</h1>
        <p className="text-gray-600">Consulta de registros de eliminaciones y facturaciones</p>
      </div>

      {/* Panel de Filtros */}
      <div className="border-2 border-gray-200 rounded-lg p-4 mb-6 bg-gray-50">
        {/* Fechas siempre visibles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
          <div>
            <label className="block text-sm font-semibold mb-1 text-gray-700">Fecha Inicio</label>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => {
                setFechaDesde(e.target.value);
                if (e.target.value) setArqueo(''); // Limpiar arqueo si hay fecha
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
                if (e.target.value) setArqueo(''); // Limpiar arqueo si hay fecha
              }}
              disabled={!!arqueo}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none disabled:bg-gray-200 disabled:cursor-not-allowed"
            />
          </div>
        </div>

        {/* Filtro Arqueo colapsable */}
        {mostrarFiltroArqueo && (
          <div className="mb-3">
            <label className="block text-sm font-semibold mb-1 text-gray-700">Arqueo</label>
            <input
              type="number"
              value={arqueo}
              onChange={(e) => {
                setArqueo(e.target.value);
                if (e.target.value) {
                  setFechaDesde(''); // Limpiar fechas si hay arqueo
                  setFechaHasta('');
                }
              }}
              placeholder="Nº Arqueo"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            />
            <small className="text-gray-500 text-xs mt-1 block">Si usa arqueo, no use fechas</small>
          </div>
        )}

        {/* Filtro Acción colapsable */}
        {mostrarFiltroAccion && (
          <div className="mb-3">
            <label className="block text-sm font-semibold mb-1 text-gray-700">Acción</label>
            <select
              value={accion}
              onChange={(e) => setAccion(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            >
              <option value="">Todas</option>
              <option value="eliminacion">Eliminación</option>
              <option value="facturacion">Facturación</option>
            </select>
          </div>
        )}

        {/* Botones */}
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
                setMostrarFiltroAccion(!mostrarFiltroAccion);
              }}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center gap-2"
              title={mostrarFiltroArqueo ? 'Ocultar filtros adicionales' : 'Mostrar filtros adicionales'}
            >
              {mostrarFiltroArqueo ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Botones de exportación */}
      {reporteGenerado && (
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
      )}

      {/* Tabla de resultados */}
      {reporteGenerado && (
        <>
          {/* Cards de estadísticas */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
              <div className="text-xs text-blue-600 font-semibold mb-1">Total Registros</div>
              <div className="text-2xl font-bold text-blue-700">{estadisticas.totalRegistros}</div>
            </div>
            <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
              <div className="text-xs text-red-600 font-semibold mb-1">Eliminaciones</div>
              <div className="text-2xl font-bold text-red-700">{estadisticas.totalEliminaciones}</div>
            </div>
            <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
              <div className="text-xs text-green-600 font-semibold mb-1">Facturaciones</div>
              <div className="text-2xl font-bold text-green-700">{estadisticas.totalFacturaciones}</div>
            </div>
            <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-4">
              <div className="text-xs text-amber-600 font-semibold mb-1">Total Facturado</div>
              <div className="text-2xl font-bold text-amber-700">{formatearMonto(estadisticas.totalMontoFacturado)}</div>
            </div>
          </div>

          <div className="flex-1 overflow-auto border rounded-lg">
            <table className="w-full">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">#</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Fecha</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Habitación</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Acción</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Hora Ingreso</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Hora Salida</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border-b">Minutos</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border-b">Monto</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Usuario Activo</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Usuario Acción</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Arqueo</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.length === 0 ? (
                  <tr>
                    <td colSpan="11" className="px-4 py-8 text-center text-gray-500">
                      No se encontraron registros
                    </td>
                  </tr>
                ) : (
                  currentItems.map((registro, index) => (
                    <tr key={registro.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">{indexOfFirstItem + index + 1}</td>
                      <td className="px-4 py-3 text-sm">{formatearFecha(registro.fecha_creacion)}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className="px-2 py-1 bg-gray-200 text-gray-800 rounded text-xs font-semibold">
                          {registro.nombre_habitacion}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          registro.accion === 'eliminacion' 
                            ? 'bg-red-100 text-red-800' 
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {registro.accion === 'eliminacion' ? 'Eliminación' : 'Facturación'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">{formatearHora(registro.hora_ingreso)}</td>
                      <td className="px-4 py-3 text-sm">{formatearHora(registro.hora_salida)}</td>
                      <td className="px-4 py-3 text-sm text-right">{registro.minutos_transcurridos} min</td>
                      <td className="px-4 py-3 text-sm text-right font-semibold text-green-700">
                        {registro.accion === 'facturacion' 
                          ? formatearMonto(registro.monto_facturado)
                          : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-center">{registro.nombre_usuario_activo || `ID: ${registro.id_usuario_activo}`}</td>
                      <td className="px-4 py-3 text-sm text-center">{registro.nombre_usuario_accion || `ID: ${registro.id_usuario_accion}`}</td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-semibold">
                          {registro.arqueo}
                        </span>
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

      {/* Modal para enviar por email */}
      {mostrarModalEmail && (
        <ModalEnviarEmail
          onClose={() => setMostrarModalEmail(false)}
          onEnviar={enviarPorEmail}
          periodo={arqueo ? `Arqueo ${arqueo}` : `${fechaDesde || 'inicio'} a ${fechaHasta || 'hoy'}`}
        />
      )}

      {/* Modal para programar reporte */}
      {mostrarModalProgramar && (
        <ModalProgramarReporte
          onClose={() => setMostrarModalProgramar(false)}
          onProgramar={programarReporte}
        />
      )}
    </div>
  );
};

// Modal para enviar por email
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

// Modal para programar reporte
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

export default ReporteHistorialHabitaciones;