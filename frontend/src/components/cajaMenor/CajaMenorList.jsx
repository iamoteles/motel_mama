import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import CajaMenorService from '../../services/CajaMenorService';
import CajaMenorModal from './CajaMenorModal';
import ErrorModal from '../common/ErrorModal';
import ConfirmDialog from '../common/ConfirmDialog';
import { usePermisos } from '../../hooks/usePermisos';
import { useArqueo } from '../../context/ArqueoContext';

const CajaMenorList = () => {
  const permisos = usePermisos('caja_menor');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  const puedeAdicionar = permisos.includes('adicionar');
  const puedeBorrar = permisos.includes('borrar');
  const { arqueoActivo, loading: loadingArqueo } = useArqueo(); // 🆕
  
  const [cajas, setCajas] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' });

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, item: null });

  useEffect(() => {
    if (!loadingArqueo && arqueoActivo) loadCajas(); // 🆕 valida arqueo antes de listar
  }, [loadingArqueo, arqueoActivo]);
  useEffect(() => { filterCajas(); }, [searchTerm, cajas]);

  const loadCajas = async () => {
    setIsLoading(true);
    const res = await CajaMenorService.getAll();
    if (res.success) {
      setCajas(res.data);
      setTotalItems(res.data.length);
    } else {
      setErrorModal({ isOpen: true, message: res.error });
    }
    setIsLoading(false);
  };

  const filterCajas = () => {
    if (!searchTerm) {
      setFiltered(cajas);
    } else {
      const filtered = cajas.filter(c =>
        c.descripcion?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFiltered(filtered);
      setTotalItems(filtered.length);
      setCurrentPage(1);
    }
  };

  const handleSave = async (data) => {
    if (!arqueoActivo) { // 🆕 validar arqueo antes de guardar
      setErrorModal({ isOpen: true, message: 'No hay un arqueo activo. No se puede guardar el registro.' });
      return;
    }
    setIsLoading(true);
    const res = selected
      ? await CajaMenorService.update(selected.id, data)
      : await CajaMenorService.create(data);
    if (res.success) {
      setShowModal(false);
      setSelected(null);
      loadCajas();
    } else {
      setErrorModal({ isOpen: true, message: res.error });
    }
    setIsLoading(false);
  };

  const handleDelete = (item) => {
    setDeleteConfirm({ isOpen: true, item });
  };

  const confirmDelete = async () => {
    const res = await CajaMenorService.delete(deleteConfirm.item.id);
    if (res.success) {
      loadCajas();
    } else {
      setErrorModal({ isOpen: true, message: res.error });
    }
    setDeleteConfirm({ isOpen: false, item: null });
  };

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
          <p>No tienes permiso para ver caja menor.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Caja Menor</h1>
        <p className="text-gray-600">Gestión de registros de caja menor</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por descripción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          />
        </div>
        {puedeAdicionar && (
          <button
            onClick={() => { setSelected(null); setShowModal(true); }}
            disabled={!arqueoActivo}
            title={!arqueoActivo ? 'No hay un arqueo activo' : undefined}
            className="flex items-center justify-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold whitespace-nowrap disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <Plus className="w-5 h-5" /> Nuevo Registro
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
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Monto</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Descripción</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Fecha</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr><td colSpan="6" className="px-4 py-8 text-center text-gray-500">No se encontraron registros</td></tr>
              ) : (
                currentItems.map((c, i) => (
                  <tr key={c.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{indexOfFirst + i + 1}</td>
                    <td className="px-4 py-3 text-sm">{c.monto}</td>
                    <td className="px-4 py-3 text-sm">{c.descripcion}</td>
                    <td className="px-4 py-3 text-sm">{new Date(c.fecha_creacion).toLocaleString('es-CO')}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        {puedeEditar && (
                          <button onClick={() => { setSelected(c); setShowModal(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit className="w-4 h-4" /></button>
                        )}
                        {puedeBorrar && (
                          <button onClick={() => handleDelete(c)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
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

      {/* Modales */}
      <CajaMenorModal isOpen={showModal} onClose={() => setShowModal(false)} onSave={handleSave} caja={selected} />
      <ErrorModal isOpen={errorModal.isOpen} onClose={() => setErrorModal({ isOpen: false, message: '' })} title="Error" message={errorModal.message} />
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        type="danger"
        message={`¿Está seguro de eliminar este registro de caja menor?`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, item: null })}
      />
    </div>
  );
};

export default CajaMenorList;