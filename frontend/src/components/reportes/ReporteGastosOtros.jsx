import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight, FileText, Download, FileDown, Mail, Clock } from 'lucide-react';
import GastosOtrosService from '../../services/GastosOtrosService';
import TipoGastoService from '../../services/TipoGastoService';
import Select from 'react-select';
import { usePermisos } from '../../hooks/usePermisos';

const ReporteGastosOtros = () => {
  const permisos = usePermisos('reporte_gastos');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');

  const [gastos, setGastos] = useState([]);
  const [tiposGasto, setTiposGasto] = useState([]);
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [tipoGasto, setTipoGasto] = useState(null);
  const [montoDesde, setMontoDesde] = useState('');
  const [montoHasta, setMontoHasta] = useState('');
  const [mostrarFiltroTipo, setMostrarFiltroTipo] = useState(true);
  const [mostrarFiltroMonto, setMostrarFiltroMonto] = useState(true);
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
    const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    setFechaDesde(primerDia.toISOString().split('T')[0]);
    setFechaHasta(hoy.toISOString().split('T')[0]);

    const loadTipos = async () => {
      const res = await TipoGastoService.getTiposGastoActivos();
      if (res.success) setTiposGasto(res.data.map(t => ({ value: t.id, label: t.nombre })));
    };
    loadTipos();
  }, []);

  const generarReporte = async () => {
    const params = new URLSearchParams();
    if (fechaDesde) params.append('fecha_desde', fechaDesde);
    if (fechaHasta) params.append('fecha_hasta', fechaHasta);
    if (tipoGasto) params.append('id_tipo_gasto', tipoGasto.value);

    const res = await GastosOtrosService.getGastosConFiltros(params.toString());
    if (res.success) {
      let gastosFiltrados = res.data;
      
      // Filtrar por rango de montos en el frontend
      if (montoDesde || montoHasta) {
        gastosFiltrados = gastosFiltrados.filter(g => {
          const monto = parseFloat(g.monto);
          const desde = montoDesde ? parseFloat(montoDesde) : -Infinity;
          const hasta = montoHasta ? parseFloat(montoHasta) : Infinity;
          return monto >= desde && monto <= hasta;
        });
      }
      
      setGastos(gastosFiltrados);
      setTotalItems(gastosFiltrados.length);
      setReporteGenerado(true);
      setMostrarFiltroTipo(false);
      setMostrarFiltroMonto(false);
      setCurrentPage(1);
    } else {
      alert('Error al generar reporte: ' + res.error);
    }
  };

  const exportar = async (formato) => {
    const result = await GastosOtrosService.exportar(
      formato,
      fechaDesde,
      fechaHasta,
      tipoGasto?.value
    );

    if (!result.success) {
      alert('Error al exportar: ' + result.error);
    }
  };

  const enviarPorEmail = async (destinatarios, mensaje) => {
    const result = await GastosOtrosService.enviarEmail(
      destinatarios,
      mensaje,
      fechaDesde,
      fechaHasta,
      tipoGasto?.value
    );

    if (result.success) {
      alert('Email enviado correctamente');
      setMostrarModalEmail(false);
    } else {
      alert('Error al enviar email: ' + result.error);
    }
  };

  const programarReporte = async (frecuencia, emails, hora) => {
    const result = await GastosOtrosService.programarReporte(
      frecuencia,
      emails,
      hora,
      tipoGasto?.value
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
    const totalMonto = gastos.reduce((sum, g) => sum + parseFloat(g.monto || 0), 0);
    const totalCredito = gastos.reduce((sum, g) => sum + parseFloat(g.credito || 0), 0);
    const cantidadRegistros = gastos.length;
    const promedioMonto = cantidadRegistros > 0 ? totalMonto / cantidadRegistros : 0;
    const promedioCredito = cantidadRegistros > 0 ? totalCredito / cantidadRegistros : 0;
    const montoMaximo = cantidadRegistros > 0 ? Math.max(...gastos.map(g => parseFloat(g.monto))) : 0;
    const montoMinimo = cantidadRegistros > 0 ? Math.min(...gastos.map(g => parseFloat(g.monto))) : 0;
    
    return { 
      totalMonto, 
      totalCredito, 
      cantidadRegistros,
      promedioMonto,
      promedioCredito,
      montoMaximo,
      montoMinimo
    };
  };

  const estadisticas = calcularEstadisticas();

  // Paginación
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = gastos.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(parseInt(e.target.value));
    setCurrentPage(1);
  };

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver reporte otros gastos.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Reporte de Gastos Varios</h1>
        <p className="text-gray-600">Consulta y exportación de gastos varios</p>
      </div>

      {/* Panel de Filtros */}
      <div className="border-2 border-gray-200 rounded-lg p-4 mb-6 bg-gray-50">
        {/* Fechas siempre visibles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
          <div>
            <label className="block text-sm font-semibold mb-1 text-gray-700">Desde</label>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-gray-700">Hasta</label>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Filtro Tipo de Gasto colapsable */}
        {mostrarFiltroTipo && (
          <div className="mb-3">
            <label className="block text-sm font-semibold mb-1 text-gray-700">Tipo de Gasto</label>
            <Select
              options={tiposGasto}
              value={tipoGasto}
              onChange={setTipoGasto}
              placeholder="Todos"
              isClearable
            />
          </div>
        )}

        {/* Filtro por rango de montos */}
        {mostrarFiltroMonto && (
          <div className="mb-3">
            <label className="block text-sm font-semibold mb-2 text-gray-700">Rango de Montos</label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <input
                  type="number"
                  placeholder="Monto desde"
                  value={montoDesde}
                  onChange={(e) => setMontoDesde(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                  step="0.01"
                  min="0"
                />
              </div>
              <div>
                <input
                  type="number"
                  placeholder="Monto hasta"
                  value={montoHasta}
                  onChange={(e) => setMontoHasta(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                  step="0.01"
                  min="0"
                />
              </div>
            </div>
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
                setMostrarFiltroTipo(!mostrarFiltroTipo);
                setMostrarFiltroMonto(!mostrarFiltroMonto);
              }}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center gap-2"
              title={mostrarFiltroTipo ? 'Ocultar filtros adicionales' : 'Mostrar filtros adicionales'}
            >
              {mostrarFiltroTipo ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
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
              <div className="text-2xl font-bold text-blue-700">{estadisticas.cantidadRegistros}</div>
            </div>
            <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
              <div className="text-xs text-green-600 font-semibold mb-1">Total Monto</div>
              <div className="text-2xl font-bold text-green-700">${estadisticas.totalMonto.toFixed(2)}</div>
              <div className="text-xs text-green-600 mt-1">Promedio: ${estadisticas.promedioMonto.toFixed(2)}</div>
            </div>
            <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
              <div className="text-xs text-purple-600 font-semibold mb-1">Total Crédito</div>
              <div className="text-2xl font-bold text-purple-700">${estadisticas.totalCredito.toFixed(2)}</div>
              <div className="text-xs text-purple-600 mt-1">Promedio: ${estadisticas.promedioCredito.toFixed(2)}</div>
            </div>
            <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-4">
              <div className="text-xs text-amber-600 font-semibold mb-1">Rango Montos</div>
              <div className="text-sm font-bold text-amber-700">
                ${estadisticas.montoMinimo.toFixed(2)}
              </div>
              <div className="text-xs text-amber-600">a ${estadisticas.montoMaximo.toFixed(2)}</div>
            </div>
          </div>

          <div className="flex-1 overflow-auto border rounded-lg">
            <table className="w-full">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">#</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Tipo</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Descripción</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border-b">Monto</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border-b">Crédito</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-gray-500">
                      No se encontraron gastos
                    </td>
                  </tr>
                ) : (
                  currentItems.map((g, index) => (
                    <tr key={g.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">{indexOfFirstItem + index + 1}</td>
                      <td className="px-4 py-3 text-sm">{g.nombre_tipo_gasto}</td>
                      <td className="px-4 py-3 text-sm">{g.descripcion}</td>
                      <td className="px-4 py-3 text-sm text-right">${g.monto.toFixed(2)}</td>
                      <td className="px-4 py-3 text-sm text-right">${g.credito.toFixed(2)}</td>
                      <td className="px-4 py-3 text-sm">{new Date(g.fecha_creacion).toLocaleDateString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {/* Fila de totales */}
              {currentItems.length > 0 && (
                <tfoot className="bg-gray-100 font-bold sticky bottom-0">
                  <tr>
                    <td colSpan="3" className="px-4 py-3 text-sm text-right border-t-2">TOTALES:</td>
                    <td className="px-4 py-3 text-sm text-right border-t-2">${estadisticas.totalMonto.toFixed(2)}</td>
                    <td className="px-4 py-3 text-sm text-right border-t-2">${estadisticas.totalCredito.toFixed(2)}</td>
                    <td className="px-4 py-3 border-t-2"></td>
                  </tr>
                </tfoot>
              )}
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
          periodo={`${fechaDesde || 'inicio'} a ${fechaHasta || 'hoy'}`}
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

export default ReporteGastosOtros;