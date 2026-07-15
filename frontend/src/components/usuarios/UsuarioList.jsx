import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, ChevronLeft, ChevronRight, Key, Shield } from 'lucide-react';
import UsuarioService from '../../services/UsuarioService';
import UsuarioModal from './UsuarioModal';
import ErrorModal from '../common/ErrorModal';
import ConfirmDialog from '../common/ConfirmDialog';
import { usePermisos } from '../../hooks/usePermisos';
import { useServerEvents } from '../../hooks/useServerEvents';

const UsuarioList = () => {
  const permisos = usePermisos('usuarios');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  const puedeAdicionar = permisos.includes('adicionar');
  const puedeBorrar = permisos.includes('borrar');

  const [usuarios, setUsuarios] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' });
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, item: null });
  const [conectados, setConectados] = useState({}); // 🆕 { [usuario_id]: true }

  const { addEventListener } = useServerEvents(); // 🆕

  const loadConectados = async () => { // 🆕
    const res = await UsuarioService.getConectados();
    if (res.success) {
      const mapa = {};
      res.data.forEach(u => { mapa[u.id] = true; });
      setConectados(mapa);
    }
  };

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => { loadUsuarios(); }, []);
  useEffect(() => { filterUsuarios(); }, [searchTerm, usuarios]);

  // 🆕 Estado de conexión en tiempo real
  useEffect(() => {
    loadConectados();
    const cleanupConectado = addEventListener('usuario:conectado', (data) => {
      setConectados(prev => ({ ...prev, [data.usuario_id]: true }));
    });
    const cleanupDesconectado = addEventListener('usuario:desconectado', (data) => {
      setConectados(prev => {
        const nuevo = { ...prev };
        delete nuevo[data.usuario_id];
        return nuevo;
      });
    });
    return () => {
      cleanupConectado();
      cleanupDesconectado();
    };
  }, [addEventListener]);

  const loadUsuarios = async () => {
    setIsLoading(true);
    const res = await UsuarioService.getAll();
    if (res.success) {
      setUsuarios(res.data);
      setTotalItems(res.data.length);
    } else {
      setErrorModal({ isOpen: true, message: res.error });
    }
    setIsLoading(false);
  };

  const filterUsuarios = () => {
    if (!searchTerm) {
      setFiltered(usuarios);
    } else {
      const filtered = usuarios.filter(u =>
        u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFiltered(filtered);
      setTotalItems(filtered.length);
      setCurrentPage(1);
    }
  };

  // Se llama cuando el modal termina exitosamente
  const handleSaveSuccess = () => {
    setShowModal(false);
    setSelected(null);
    loadUsuarios(); // Recarga la lista
  };

  const handleDelete = (item) => {
    setDeleteConfirm({ isOpen: true, item });
  };

  const confirmDelete = async () => {
    const res = await UsuarioService.delete(deleteConfirm.item.id);
    if (res.success) {
      loadUsuarios();
    } else {
      setErrorModal({ isOpen: true, message: res.error });
    }
    setDeleteConfirm({ isOpen: false, item: null });
  };

  // Paginación
  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const currentItems = filtered.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver los usuarios.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Usuarios</h1>
        <p className="text-gray-600">Gestión de usuarios del sistema</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nombre o email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          />
        </div>
        {puedeAdicionar && (
          <button
            onClick={() => { setSelected(null); setShowModal(true); }}
            className="flex items-center justify-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold whitespace-nowrap"
          >
            <Plus className="w-5 h-5" /> Nuevo Usuario
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto border rounded-lg">
        {isLoading ? (
          <div className="flex items-center justify-center h-64"><div className="text-gray-500">Cargando...</div></div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">#</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Nombre</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">En línea</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Email</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Perfil</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Arqueo login</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Activo</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-gray-500">No se encontraron usuarios</td>
                </tr>
              ) : (
                currentItems.map((u, i) => (
                  <tr key={u.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{indexOfFirst + i + 1}</td>
                    <td className="px-4 py-3 text-sm font-medium">{u.nombre}</td>
                    <td className="px-4 py-3 text-center">
                      {conectados[u.id] ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full" title="En línea ahora">
                          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                          En línea
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">{u.email}</td>
                    <td className="px-4 py-3 text-sm">
                        {u.perfil ? u.perfil.nombre : 'Sin perfil'}
                    </td>
                    <td className="px-4 py-3 text-sm text-center">
                      {u.ultimo_arqueo_login != null ? `#${u.ultimo_arqueo_login}` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${u.activo ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                        {u.activo ? '✓' : '✗'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        {puedeEditar && (
                        <button onClick={() => { setSelected(u); setShowModal(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit className="w-4 h-4" /></button>
                        )}
                        {puedeBorrar && (
                          <button onClick={() => handleDelete(u)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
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
          <select value={itemsPerPage} onChange={(e) => { setItemsPerPage(parseInt(e.target.value)); setCurrentPage(1); }} className="px-3 py-1 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none">
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <span className="text-sm text-gray-600">usuarios (Total: {totalItems})</span>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1} className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm text-gray-600">Página {currentPage} de {totalPages || 1}</span>
          <button onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages || totalPages === 0} className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Modales */}
      <UsuarioModal 
        isOpen={showModal} 
        onClose={() => { setShowModal(false); setSelected(null); }} 
        onSaveSuccess={handleSaveSuccess} 
        usuario={selected} 
      />
      <ErrorModal isOpen={errorModal.isOpen} onClose={() => setErrorModal({ isOpen: false, message: '' })} title="Error" message={errorModal.message} />
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        type="danger"
        message={`¿Está seguro de eliminar al usuario "${deleteConfirm.item?.nombre}"?`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, item: null })}
      />
    </div>
  );
};

export default UsuarioList;