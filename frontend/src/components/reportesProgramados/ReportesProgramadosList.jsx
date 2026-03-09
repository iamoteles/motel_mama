// ReportesProgramadosList.jsx
import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, ChevronLeft, ChevronRight, Clock, Pause, Play, Mail, Calendar, AlertCircle, FileText, DollarSign, Users, Package } from 'lucide-react';
import ReportesProgramadosService from '../../services/ReportesProgramadosService';
import ConfirmDialog from '../common/ConfirmDialog';
import { usePermisos } from '../../hooks/usePermisos';

const ReportesProgramadosList = () => {
  const permisos = usePermisos('reportes_programado');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  
  const [reportes, setReportes] = useState([]);
  const [filtered, setFiltered]           = useState([]);
  const [searchTerm, setSearchTerm]       = useState('');
  const [isLoading, setIsLoading]         = useState(false);

  // Paginación
  const [currentPage, setCurrentPage]     = useState(1);
  const [itemsPerPage, setItemsPerPage]   = useState(10);
  const [totalItems, setTotalItems]       = useState(0);

  // Modal confirmación
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, reporte: null });

  useEffect(() => { loadReportes(); }, []);
  useEffect(() => { filterReportes(); }, [searchTerm, reportes]);

  const loadReportes = async () => {
    setIsLoading(true);
    const res = await ReportesProgramadosService.listarTodos();
    if (res.success && Array.isArray(res.data)) setReportes(res.data);
    setIsLoading(false);
  };

  const filterReportes = () => {
    let data = reportes;
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      data = reportes.filter(r =>
        r.tipo_reporte?.toLowerCase().includes(s) ||
        r.frecuencia?.toLowerCase().includes(s) ||
        r.emails?.some(e => e.toLowerCase().includes(s))
      );
    }
    setFiltered(data);
    setTotalItems(data.length);
    setCurrentPage(1);
  };

  const handleDelete = (reporte) => setDeleteConfirm({ isOpen: true, reporte });
  const confirmDelete = async () => {
    const r = deleteConfirm.reporte;

    setDeleteConfirm({ isOpen: false, reporte: null });
    const res = await ReportesProgramadosService.cancelar(r.job_id);
    if (res.success) loadReportes();
  };

  const togglePausar = async (reporte) => {
    const res = reporte.activo
      ? await ReportesProgramadosService.pausar(reporte.job_id)
      : await ReportesProgramadosService.reanudar(reporte.job_id);
    if (res.success) loadReportes();
  };

  // Paginación
  const idxLast = currentPage * itemsPerPage;
  const idxFirst = idxLast - itemsPerPage;
  const currentItems = filtered.slice(idxFirst, idxLast);
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

  const icons = {
    gastos_varios: <DollarSign className="w-5 h-5" />,
    ventas: <FileText className="w-5 h-5" />,
    clientes: <Users className="w-5 h-5" />,
    productos: <Package className="w-5 h-5" />,
  };

  const colors = {
    gastos_varios: 'bg-red-100 text-red-700 border-red-300',
    ventas: 'bg-green-100 text-green-700 border-green-300',
    clientes: 'bg-blue-100 text-blue-700 border-blue-300',
    productos: 'bg-purple-100 text-purple-700 border-purple-300',
  };

  const frecColors = {
    diario: 'bg-blue-50 text-blue-700',
    semanal: 'bg-green-50 text-green-700',
    quincenal: 'bg-purple-50 text-purple-700',
    mensual: 'bg-orange-50 text-orange-700',
  };

  const fmt = (iso) =>
    iso
      ? new Date(iso).toLocaleString('es-ES', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '-';

    if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver los reportes programados.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Reportes Programados</h1>
          <p className="text-gray-600">Gestión de envíos automáticos de reportes</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por tipo, frecuencia o correo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Tabla */}
      <div className="flex-1 overflow-auto border rounded-lg">
        {isLoading ? (
          <div className="flex items-center justify-center h-64 text-gray-500">Cargando...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">#</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Tipo</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Frecuencia</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Hora</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Próxima</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Para</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Estado</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-gray-500">
                    No se encontraron reportes programados
                  </td>
                </tr>
              ) : (
                currentItems.map((r, i) => (
                  <tr key={r.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{idxFirst + i + 1}</td>
                    <td className="px-4 py-3">
                      <div className={`inline-flex items-center gap-2 px-2 py-1 rounded border ${colors[r.tipo_reporte] || 'bg-gray-100 text-gray-700 border-gray-300'}`}>
                        {icons[r.tipo_reporte] || <FileText className="w-4 h-4" />}
                        <span className="text-sm font-medium capitalize">{r.tipo_reporte?.replace('_', ' ')}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${frecColors[r.frecuencia] || 'bg-gray-50 text-gray-700'}`}>
                        {r.frecuencia}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">{r.hora}</td>
                    <td className="px-4 py-3 text-sm">{fmt(r.proxima_ejecucion)}</td>
                    <td className="px-4 py-3 text-sm max-w-xs truncate">{r.emails?.join(', ')}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${r.activo ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                        {r.activo ? '✓' : '✗'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        {puedeEditar && (
                          <button
                            onClick={() => togglePausar(r)}
                            className={`p-2 rounded-lg transition ${r.activo ? 'text-yellow-600 hover:bg-yellow-50' : 'text-green-600 hover:bg-green-50'}`}
                            title={r.activo ? 'Pausar' : 'Reanudar'}
                          >
                            {r.activo ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </button>
                        )}
                        {puedeEditar && (
                          <button
                            onClick={() => handleDelete(r)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Cancelar reporte"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Paginación */}
      <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Mostrar</span>
          <select
            value={itemsPerPage}
            onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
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
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm text-gray-600">Página {currentPage} de {totalPages}</span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Confirmación de cancelación */}
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        type="danger"
        message={`¿Está seguro de cancelar el reporte "${deleteConfirm.reporte?.tipo_reporte}" (${deleteConfirm.reporte?.frecuencia})?`}
        confirmText="Cancelar reporte"
        cancelText="No"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, reporte: null })}
      />
    </div>
  );
};

export default ReportesProgramadosList;