import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import TipoHabitacionReservaService from '../../services/TipoHabitacionReservaService';
import TipoHabitacionReservaModal from './TipoHabitacionReservaModal';
import ErrorModal from '../common/ErrorModal';
import ConfirmDialog from '../common/ConfirmDialog';
import { usePermisos } from '../../hooks/usePermisos';

const TipoHabitacionReservaList = () => {
  const permisos       = usePermisos('tipo_reserva');
  const puedeListar    = permisos.includes('listar');
  const puedeEditar    = permisos.includes('editar');
  const puedeAdicionar = permisos.includes('adicionar');
  const puedeBorrar    = permisos.includes('borrar');

  const [tipos, setTipos]                 = useState([]);
  const [filteredTipos, setFilteredTipos] = useState([]);
  const [searchTerm, setSearchTerm]       = useState('');
  const [showModal, setShowModal]         = useState(false);
  const [selectedTipo, setSelectedTipo]   = useState(null);
  const [isLoading, setIsLoading]         = useState(false);
  const [errorModal, setErrorModal]       = useState({ isOpen: false, message: '' });
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, tipo: null });
  const [currentPage, setCurrentPage]     = useState(1);
  const [itemsPerPage, setItemsPerPage]   = useState(10);
  const [totalItems, setTotalItems]       = useState(0);

  useEffect(() => { if (puedeListar) loadTipos(); }, [puedeListar]);
  useEffect(() => { filterTipos(); }, [searchTerm, tipos]);

  const loadTipos = async () => {
    setIsLoading(true);
    const result = await TipoHabitacionReservaService.getTipos(0, 1000);
    if (result.success) { setTipos(result.data); setTotalItems(result.data.length); }
    else setErrorModal({ isOpen: true, message: result.error });
    setIsLoading(false);
  };

  const filterTipos = () => {
    const filtered = searchTerm
      ? tipos.filter(t =>
          t.tipo_habitacion?.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
        )
      : tipos;
    setFilteredTipos(filtered);
    setTotalItems(filtered.length);
    if (searchTerm) setCurrentPage(1);
  };

  const handleAdd    = () => { setSelectedTipo(null); setShowModal(true); };
  const handleEdit   = (t) => { setSelectedTipo(t); setShowModal(true); };
  const handleDelete = (t) => setDeleteConfirm({ isOpen: true, tipo: t });

  const confirmDelete = async () => {
    const tipo = deleteConfirm.tipo;
    setDeleteConfirm({ isOpen: false, tipo: null });
    const result = await TipoHabitacionReservaService.deleteTipo(tipo.id);
    if (result.success) loadTipos();
    else setErrorModal({ isOpen: true, message: result.error });
  };

  const handleSave = async (tipoData) => {
    setIsLoading(true);
    const result = selectedTipo?.id
      ? await TipoHabitacionReservaService.updateTipo(selectedTipo.id, tipoData)
      : await TipoHabitacionReservaService.createTipo(tipoData);
    if (result.success) { setShowModal(false); setSelectedTipo(null); loadTipos(); }
    else setErrorModal({ isOpen: true, message: `Error ${result.status || ''}: ${result.error}` });
    setIsLoading(false);
  };

  const indexOfLastItem  = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems     = filteredTipos.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages       = Math.ceil(totalItems / itemsPerPage);

  const resumenPrecios = (preciosStr) => {
    const obj = TipoHabitacionReservaService.parsearPrecios(preciosStr);
    const entries = Object.entries(obj)
      .map(([k, v]) => ({ min: parseInt(k), precio: v }))
      .sort((a, b) => a.min - b.min);
    if (!entries.length) return <span className="text-gray-400 italic text-xs">Sin precios</span>;
    return (
      <div className="flex flex-wrap gap-1">
        {entries.map(({ min, precio }) => (
          <span key={min} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-purple-50 text-purple-700 font-medium">
            {min}min · ${Number(precio).toLocaleString('es-CO')}
          </span>
        ))}
      </div>
    );
  };

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver esta sección.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Tipos de Habitación (Reservas)</h1>
        <p className="text-gray-600">Precios por minutos para cada tipo de habitación</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nombre de habitación..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          />
        </div>
        {puedeAdicionar && (
          <button
            onClick={handleAdd}
            className="flex items-center justify-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold whitespace-nowrap"
          >
            <Plus className="w-5 h-5" /> Nuevo Tipo
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto border rounded-lg">
        {isLoading ? (
          <div className="flex items-center justify-center h-64 text-gray-500">Cargando...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">#</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Activo</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Habitación</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Precios (min → valor)</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr><td colSpan="5" className="px-4 py-8 text-center text-gray-500">No se encontraron tipos</td></tr>
              ) : (
                currentItems.map((tipo, index) => (
                  <tr key={tipo.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{indexOfFirstItem + index + 1}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${
                        tipo.activo ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                      }`}>
                        {tipo.activo ? '✓' : '✗'}
                      </span>
                    </td>
                    {/* Nombre viene de la relación tipo_habitacion */}
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium">{tipo.tipo_habitacion?.nombre || '—'}</div>
                      <div className="text-xs text-gray-400">ID hab: {tipo.tipo_habitacion_id}</div>
                    </td>
                    <td className="px-4 py-3">{resumenPrecios(tipo.precios)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        {puedeEditar && (
                          <button onClick={() => handleEdit(tipo)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition" title="Editar">
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {puedeBorrar && (
                          <button onClick={() => handleDelete(tipo)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition" title="Eliminar">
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

      <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Mostrar</span>
          <select value={itemsPerPage}
            onChange={(e) => { setItemsPerPage(parseInt(e.target.value)); setCurrentPage(1); }}
            className="px-3 py-1 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none">
            {[5, 10, 25, 50].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
          <span className="text-sm text-gray-600">registros (Total: {totalItems})</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setCurrentPage(p => p - 1)} disabled={currentPage === 1}
            className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm text-gray-600">Página {currentPage} de {totalPages || 1}</span>
          <button onClick={() => setCurrentPage(p => p + 1)} disabled={currentPage === totalPages || totalPages === 0}
            className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {(puedeAdicionar || puedeEditar) && (
        <TipoHabitacionReservaModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
          tipoHabitacionReserva={selectedTipo}
        />
      )}

      {puedeBorrar && (
        <ConfirmDialog
          isOpen={deleteConfirm.isOpen}
          type="danger"
          message={`¿Eliminar el tipo "${deleteConfirm.tipo?.tipo_habitacion?.nombre || ''}"?`}
          confirmText="Eliminar" cancelText="Cancelar"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteConfirm({ isOpen: false, tipo: null })}
        />
      )}

      <ErrorModal
        isOpen={errorModal.isOpen}
        onClose={() => setErrorModal({ isOpen: false, message: '' })}
        title="Error" message={errorModal.message}
      />
    </div>
  );
};

export default TipoHabitacionReservaList;