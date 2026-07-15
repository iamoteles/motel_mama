import React, { useState } from 'react';
import { 
  ChevronUp, 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight, 
  FileText, 
  Download, 
  FileDown, 
  Mail, 
  Clock, 
  Shield,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react';
import VentaService from '../../services/VentaService';
import { usePermisos } from '../../hooks/usePermisos';

const ReporteEntradasMensual = () => {
  const permisos = usePermisos('reporte_entradas_mensual');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');

  const [datos, setDatos] = useState([]);
  const [totalGeneral, setTotalGeneral] = useState(0);
  const [mesInicio, setMesInicio] = useState('');
  const [anioInicio, setAnioInicio] = useState('');
  const [mesFin, setMesFin] = useState('');
  const [anioFin, setAnioFin] = useState('');
  const [mostrarFiltros, setMostrarFiltros] = useState(true);
  const [reporteGenerado, setReporteGenerado] = useState(false);
  const [mostrarModalEmail, setMostrarModalEmail] = useState(false);
  const [mostrarModalProgramar, setMostrarModalProgramar] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [totalItems, setTotalItems] = useState(0);

  const meses = [
    { value: '', label: 'Todos' },
    { value: 1, label: 'Enero' },
    { value: 2, label: 'Febrero' },
    { value: 3, label: 'Marzo' },
    { value: 4, label: 'Abril' },
    { value: 5, label: 'Mayo' },
    { value: 6, label: 'Junio' },
    { value: 7, label: 'Julio' },
    { value: 8, label: 'Agosto' },
    { value: 9, label: 'Septiembre' },
    { value: 10, label: 'Octubre' },
    { value: 11, label: 'Noviembre' },
    { value: 12, label: 'Diciembre' }
  ];

  const generarReporte = async () => {
    // Solo validar que si hay mes, debe haber año
    if ((mesInicio && !anioInicio) || (mesFin && !anioFin)) {
      alert('Si selecciona un mes, debe indicar el año correspondiente');
      return;
    }

    const filtros = {
      mes_inicio: mesInicio || null,
      anio_inicio: anioInicio || null,
      mes_fin: mesFin || null,
      anio_fin: anioFin || null
    };

    const res = await VentaService.getReporteEntradasMensual(filtros);
    
    if (res.success) {
      setDatos(res.data);
      setTotalGeneral(res.total_general_entradas || 0);
      setTotalItems(res.data.length);
      setReporteGenerado(true);
      setMostrarFiltros(false);
      setCurrentPage(1);
    } else {
      alert('Error al generar reporte: ' + res.error);
    }
  };

  const exportar = async (formato) => {
    if (datos.length === 0) {
      alert('No hay datos para exportar');
      return;
    }
    const result = await VentaService.exportarEntradasMensual(
      formato, 
      mesInicio, 
      anioInicio, 
      mesFin, 
      anioFin
    );
    if (!result.success) {
      alert(`Error al exportar ${formato.toUpperCase()}: ` + result.error);
    }
  };

  const enviarPorEmail = async (destinatarios, mensaje) => {
    const result = await VentaService.enviarEmailEntradasMensual(
      destinatarios, 
      mensaje,
      mesInicio,
      anioInicio,
      mesFin,
      anioFin
    );
    if (result.success) {
      alert('Email enviado correctamente');
      setMostrarModalEmail(false);
    } else {
      alert('Error al enviar email: ' + result.error);
    }
  };

  const programarReporte = async (frecuencia, emails, hora) => {
    const result = await VentaService.programarReporteEntradasMensual(frecuencia, emails, hora);
    if (result.success) {
      alert('Reporte programado correctamente');
      setMostrarModalProgramar(false);
    } else {
      alert('Error al programar reporte: ' + result.error);
    }
  };

  // Icono de tendencia
  const IconoTendencia = ({ tendencia }) => {
    const clases = {
      subio: 'text-green-600',
      bajo: 'text-red-600',
      igual: 'text-gray-500'
    };
    
    const Icono = {
      subio: TrendingUp,
      bajo: TrendingDown,
      igual: Minus
    }[tendencia];
    
    return (
      <div className={`flex items-center justify-center ${clases[tendencia]}`}>
        <Icono className="w-6 h-6" />
      </div>
    );
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = datos.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const handlePageChange = (pageNumber) => setCurrentPage(pageNumber);
  
  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(parseInt(e.target.value));
    setCurrentPage(1);
  };

  const formatearNumero = (num) => new Intl.NumberFormat('es-CO').format(num || 0);

  const getPeriodoTexto = () => {
    const partes = [];
    
    if (anioInicio) {
      const mesInicioNombre = mesInicio ? meses.find(m => m.value === parseInt(mesInicio))?.label : 'Enero';
      partes.push(`Desde: ${mesInicioNombre} ${anioInicio}`);
    }
    
    if (anioFin) {
      const mesFinNombre = mesFin ? meses.find(m => m.value === parseInt(mesFin))?.label : 'Diciembre';
      partes.push(`Hasta: ${mesFinNombre} ${anioFin}`);
    }
    
    if (partes.length === 0) return 'Todos los meses disponibles';
    return partes.join(' - ');
  };

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver reporte de entradas mensual.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Reporte de Entradas por Mes</h1>
        <p className="text-gray-600">Análisis mensual de entradas con tendencias</p>
      </div>

      {/* Panel de Filtros */}
      <div className="border-2 border-gray-200 rounded-lg p-4 mb-6 bg-gray-50">
        {mostrarFiltros && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm font-semibold mb-1 text-gray-700">Mes Inicio</label>
              <select 
                value={mesInicio} 
                onChange={(e) => setMesInicio(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
              >
                {meses.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-gray-700">Año Inicio</label>
              <input 
                type="number" 
                value={anioInicio}
                onChange={(e) => setAnioInicio(e.target.value)}
                placeholder="Ej: 2025"
                min="2000"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-gray-700">Mes Fin</label>
              <select 
                value={mesFin} 
                onChange={(e) => setMesFin(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
              >
                {meses.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-gray-700">Año Fin</label>
              <input 
                type="number" 
                value={anioFin}
                onChange={(e) => setAnioFin(e.target.value)}
                placeholder="Ej: 2025"
                min="2000"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
              />
            </div>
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
              onClick={() => setMostrarFiltros(!mostrarFiltros)} 
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center gap-2"
            >
              {mostrarFiltros ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {reporteGenerado && (
        <>
          {/* Botones de exportación */}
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

          {/* Estadísticas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
              <div className="text-xs text-blue-600 font-semibold mb-1">Total Meses</div>
              <div className="text-2xl font-bold text-blue-700">{formatearNumero(totalItems)}</div>
            </div>
            <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
              <div className="text-xs text-green-600 font-semibold mb-1">Total Entradas General</div>
              <div className="text-2xl font-bold text-green-700">{formatearNumero(totalGeneral)}</div>
            </div>
            <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
              <div className="text-xs text-purple-600 font-semibold mb-1">Período</div>
              <div className="text-sm font-bold text-purple-700 truncate">{getPeriodoTexto()}</div>
            </div>
          </div>

          {/* Leyenda de tendencias */}
          <div className="flex gap-4 mb-4 text-sm">
            <div className="flex items-center gap-1">
              <TrendingUp className="w-4 h-4 text-green-600" />
              <span>Subió vs mes anterior</span>
            </div>
            <div className="flex items-center gap-1">
              <TrendingDown className="w-4 h-4 text-red-600" />
              <span>Bajó vs mes anterior</span>
            </div>
            <div className="flex items-center gap-1">
              <Minus className="w-4 h-4 text-gray-500" />
              <span>Igual al mes anterior</span>
            </div>
          </div>

          {/* Tabla */}
          <div className="flex-1 overflow-auto border rounded-lg">
            <table className="w-full">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">#</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Mes y Año</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Tendencia</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border-b">Cantidad Entradas</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border-b">Diferencia</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-8 text-center text-gray-500">
                      No se encontraron registros
                    </td>
                  </tr>
                ) : (
                  currentItems.map((registro, index) => (
                    <tr key={`${registro.anio}-${registro.mes}`} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">{indexOfFirstItem + index + 1}</td>
                      <td className="px-4 py-3 text-sm font-medium">{registro.mes_anio}</td>
                      <td className="px-4 py-3">
                        <IconoTendencia tendencia={registro.tendencia} />
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-bold text-gray-800">
                        {formatearNumero(registro.total_entradas)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right">
                        {registro.diferencia > 0 ? (
                          <span className={`font-semibold ${
                            registro.tendencia === 'subio' ? 'text-green-600' : 
                            registro.tendencia === 'bajo' ? 'text-red-600' : 'text-gray-500'
                          }`}>
                            {registro.tendencia === 'subio' ? '+' : registro.tendencia === 'bajo' ? '-' : ''}
                            {formatearNumero(registro.diferencia)}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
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
                <option value={6}>6</option>
                <option value={12}>12</option>
                <option value={24}>24</option>
              </select>
              <span className="text-sm text-gray-600">meses (Total: {totalItems})</span>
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
          periodo={getPeriodoTexto()} 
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

const ModalEnviarEmail = ({ onClose, onEnviar, periodo }) => {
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
  const [frecuencia, setFrecuencia] = useState('mensual');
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
            <strong>Nota:</strong> El reporte se enviará automáticamente con los últimos 12 meses.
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

export default ReporteEntradasMensual;