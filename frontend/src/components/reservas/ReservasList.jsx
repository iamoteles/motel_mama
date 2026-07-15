import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, ChevronLeft, ChevronRight, Shield, CheckCircle } from 'lucide-react';
import ReservaService from '../../services/ReservaService';
import ReservaModal from './ReservaModal';
import ErrorModal from '../common/ErrorModal';
import ConfirmDialog from '../common/ConfirmDialog';
import { usePermisos } from '../../hooks/usePermisos';

const CANAL_LABELS = { interno: 'Interno', web: 'Web', llamada: 'Llamada', whatsapp: 'WhatsApp' };

const ReservasList = () => {
  const permisos       = usePermisos('reservar');
  const puedeListar    = permisos.includes('listar');
  const puedeEditar    = permisos.includes('editar');
  const puedeAdicionar = permisos.includes('adicionar');
  const puedeBorrar    = permisos.includes('borrar');

  const [reservas, setReservas]                 = useState([]);
  const [filteredReservas, setFilteredReservas] = useState([]);
  const [searchTerm, setSearchTerm]             = useState('');
  const [filtroEstado, setFiltroEstado]         = useState('');
  const [showModal, setShowModal]               = useState(false);
  const [selectedReserva, setSelectedReserva]   = useState(null);
  const [isLoading, setIsLoading]               = useState(false);
  const [errorModal, setErrorModal]             = useState({ isOpen: false, message: '' });
  const [deleteConfirm, setDeleteConfirm]       = useState({ isOpen: false, reserva: null });
  const [finalizarConfirm, setFinalizarConfirm] = useState({ isOpen: false, reserva: null });
  const [currentPage, setCurrentPage]           = useState(1);
  const [itemsPerPage, setItemsPerPage]         = useState(10);
  const [totalItems, setTotalItems]             = useState(0);

  useEffect(() => { if (puedeListar) loadReservas(); }, [puedeListar]);
  useEffect(() => { filterReservas(); }, [searchTerm, filtroEstado, reservas]);

  const loadReservas = async () => {
    setIsLoading(true);
    const result = await ReservaService.getReservas(0, 1000);
    if (result.success) setReservas(result.data);
    else setErrorModal({ isOpen: true, message: result.error });
    setIsLoading(false);
  };

  const filterReservas = () => {
    let filtered = reservas;
    if (filtroEstado) filtered = filtered.filter(r => r.estado === filtroEstado);
    if (searchTerm) {
      const t = searchTerm.toLowerCase();
      filtered = filtered.filter(r =>
        r.nombre_cliente?.toLowerCase().includes(t) ||
        r.documento?.includes(searchTerm) ||
        r.telefono?.includes(searchTerm)
      );
    }
    setFilteredReservas(filtered);
    setTotalItems(filtered.length);
    setCurrentPage(1);
  };

  const handleAdd       = () => { setSelectedReserva(null); setShowModal(true); };
  const handleEdit      = (r) => { setSelectedReserva(r); setShowModal(true); };
  const handleDelete    = (r) => setDeleteConfirm({ isOpen: true, reserva: r });
  const handleFinalizar = (r) => setFinalizarConfirm({ isOpen: true, reserva: r });

  const confirmDelete = async () => {
    const r = deleteConfirm.reserva;
    setDeleteConfirm({ isOpen: false, reserva: null });
    const result = await ReservaService.deleteReserva(r.id);
    if (result.success) loadReservas();
    else setErrorModal({ isOpen: true, message: result.error });
  };

  const confirmFinalizar = async () => {
    const r = finalizarConfirm.reserva;
    setFinalizarConfirm({ isOpen: false, reserva: null });
    const result = await ReservaService.finalizarReserva(r.id);
    if (result.success) loadReservas();
    else setErrorModal({ isOpen: true, message: result.error });
  };

  const handleSave = async (reservaData) => {
    setIsLoading(true);
    const result = selectedReserva?.id
      ? await ReservaService.updateReserva(selectedReserva.id, reservaData)
      : await ReservaService.createReserva(reservaData);
    if (result.success) { setShowModal(false); setSelectedReserva(null); loadReservas(); }
    else setErrorModal({ isOpen: true, message: `Error ${result.status || ''}: ${result.error}` });
    setIsLoading(false);
  };

  const indexOfLastItem  = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems     = filteredReservas.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages       = Math.ceil(totalItems / itemsPerPage);

  const formatMinutos = (min) => {
    if (!min) return '—';
    const m = parseInt(min);
    if (m < 60) return `${m}min`;
    const h = Math.floor(m / 60), r = m % 60;
    return r > 0 ? `${h}h ${r}min` : `${h}h`;
  };

  const formatFecha = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
  };

  const getEstadoBadge = (estado) => {
    if (estado === 'reservada')  return 'bg-blue-50 text-blue-700';
    if (estado === 'finalizada') return 'bg-gray-100 text-gray-600';
    return 'bg-gray-100 text-gray-500';
  };

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver reservas.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Reservas</h1>
        <p className="text-gray-600">Gestión de reservas del motel</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input type="text" placeholder="Buscar por cliente, teléfono o documento..."
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none" />
        </div>
        <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}
          className="px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none">
          <option value="">Todos los estados</option>
          <option value="reservada">Reservada</option>
          <option value="finalizada">Finalizada</option>
        </select>
        {puedeAdicionar && (
          <button onClick={handleAdd}
            className="flex items-center justify-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold whitespace-nowrap">
            <Plus className="w-5 h-5" /> Nueva Reserva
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
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Cliente</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Habitación</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Tiempo</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border-b">Precio</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Entrada</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Canal</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Estado</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr><td colSpan="9" className="px-4 py-8 text-center text-gray-500">No se encontraron reservas</td></tr>
              ) : (
                currentItems.map((reserva, index) => (
                  <tr key={reserva.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{indexOfFirstItem + index + 1}</td>
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium">
                        {reserva.nombre_cliente || <span className="text-gray-400 italic">Sin nombre</span>}
                      </div>
                      {reserva.telefono  && <div className="text-xs text-gray-500">{reserva.telefono}</div>}
                      {reserva.documento && <div className="text-xs text-gray-400">{reserva.documento}</div>}
                    </td>
                    <td className="px-4 py-3 text-sm">{reserva.habitacion || reserva.tipo_habitacion_reserva?.nombre || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700">
                        {formatMinutos(reserva.minutos)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-semibold text-green-700">
                      {reserva.precio ? `$${parseFloat(reserva.precio).toLocaleString('es-CO')}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm">{formatFecha(reserva.fecha_entrada)}</td>
                    <td className="px-4 py-3 text-sm">{CANAL_LABELS[reserva.canal] || reserva.canal}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold capitalize ${getEstadoBadge(reserva.estado)}`}>
                        {reserva.estado}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {puedeEditar && reserva.estado === 'reservada' && (
                          <button onClick={() => handleFinalizar(reserva)}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition" title="Finalizar">
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        {puedeEditar && (
                          <button onClick={() => handleEdit(reserva)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition" title="Editar">
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {puedeBorrar && (
                          <button onClick={() => handleDelete(reserva)}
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
          <select value={itemsPerPage} onChange={(e) => { setItemsPerPage(parseInt(e.target.value)); setCurrentPage(1); }}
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
        <ReservaModal isOpen={showModal} onClose={() => setShowModal(false)} onSave={handleSave} reserva={selectedReserva} />
      )}
      {puedeEditar && (
        <ConfirmDialog isOpen={finalizarConfirm.isOpen} type="warning"
          message={`¿Finalizar la reserva${finalizarConfirm.reserva?.nombre_cliente ? ` de "${finalizarConfirm.reserva.nombre_cliente}"` : ''}?`}
          confirmText="Finalizar" cancelText="Cancelar"
          onConfirm={confirmFinalizar} onCancel={() => setFinalizarConfirm({ isOpen: false, reserva: null })} />
      )}
      {puedeBorrar && (
        <ConfirmDialog isOpen={deleteConfirm.isOpen} type="danger"
          message={`¿Eliminar esta reserva${deleteConfirm.reserva?.nombre_cliente ? ` de "${deleteConfirm.reserva.nombre_cliente}"` : ''}?`}
          confirmText="Eliminar" cancelText="Cancelar"
          onConfirm={confirmDelete} onCancel={() => setDeleteConfirm({ isOpen: false, reserva: null })} />
      )}
      <ErrorModal isOpen={errorModal.isOpen} onClose={() => setErrorModal({ isOpen: false, message: '' })}
        title="Error" message={errorModal.message} />
    </div>
  );
};

export default ReservasList;