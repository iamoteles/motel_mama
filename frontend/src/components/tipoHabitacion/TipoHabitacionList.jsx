import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import TipoHabitacionService from '../../services/TipoHabitacionService';
import TipoHabitacionModal from './TipoHabitacionModal';
import ErrorModal from '../common/ErrorModal';
import ConfirmDialog from '../common/ConfirmDialog';
import { usePermisos } from '../../hooks/usePermisos';

const TipoHabitacionList = () => {
  const permisos = usePermisos('tipo-habitacion');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  const puedeAdicionar = permisos.includes('adicionar');
  const puedeBorrar = permisos.includes('borrar');

  const [tipos, setTipos] = useState([]);
  const [filteredTipos, setFilteredTipos] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedTipo, setSelectedTipo] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' });
  
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    tipo: null
  });
  
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    if (puedeListar) {
      loadTipos();
    }
  }, [puedeListar]);

  useEffect(() => {
    filterTipos();
  }, [searchTerm, tipos]);

  const loadTipos = async () => {
    setIsLoading(true);
    const result = await TipoHabitacionService.getTiposHabitacion(0, 100);
    
    if (result.success) {
      setTipos(result.data);
      setTotalItems(result.data.length);
    } else {
      setErrorModal({
        isOpen: true,
        message: result.error
      });
    }
    setIsLoading(false);
  };

  const filterTipos = () => {
    if (!searchTerm) {
      setFilteredTipos(tipos);
      setTotalItems(tipos.length);
    } else {
      const filtered = tipos.filter(t => 
        t.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredTipos(filtered);
      setTotalItems(filtered.length);
      setCurrentPage(1);
    }
  };

  const handleAdd = () => {
    setSelectedTipo(null);
    setShowModal(true);
  };

  const handleEdit = (tipo) => {
    setSelectedTipo(tipo);
    setShowModal(true);
  };

  const handleDelete = (tipo) => {
    setDeleteConfirm({
      isOpen: true,
      tipo: tipo
    });
  };

  const confirmDelete = async () => {
    const tipo = deleteConfirm.tipo;
    setDeleteConfirm({ isOpen: false, tipo: null });

    const id = tipo.id || tipo.tipo_id;
    const result = await TipoHabitacionService.deleteTipoHabitacion(id);
    
    if (result.success) {
      loadTipos();
    } else {
      setErrorModal({
        isOpen: true,
        message: result.error
      });
    }
  };

  const handleSave = async (tipoData) => {
    setIsLoading(true);
    let result;
    
    if (selectedTipo) {
      const id = selectedTipo.id || selectedTipo.tipo_id;
      result = await TipoHabitacionService.updateTipoHabitacion(id, tipoData);
    } else {
      result = await TipoHabitacionService.createTipoHabitacion(tipoData);
    }
    
    if (result.success) {
      setShowModal(false);
      setSelectedTipo(null);
      loadTipos();
    } else {
      setErrorModal({
        isOpen: true,
        message: `Error ${result.status || ''}: ${result.error}`
      });
    }
    setIsLoading(false);
  };

  const formatPrecios = (precios) => {
    if (!precios) return 'N/A';
    
    let preciosObj = precios;
    if (typeof precios === 'string') {
      try {
        preciosObj = JSON.parse(precios);
      } catch (e) {
        return 'Error en formato';
      }
    }
    
    return Object.entries(preciosObj)
      .map(([key, value]) => `${key}: $${parseFloat(value).toLocaleString()}`)
      .join(', ');
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredTipos.slice(indexOfFirstItem, indexOfLastItem);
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
          <p>No tienes permiso para ver tipos de habitación.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Tipos de Habitación</h1>
        <p className="text-gray-600">Gestión de tipos de habitación y sus precios</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nombre..."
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
            <Plus className="w-5 h-5" />
            Nuevo Tipo
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto border rounded-lg">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-500">Cargando...</div>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">#</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Activo</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Nombre</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Precios</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-gray-500">
                    No se encontraron tipos de habitación
                  </td>
                </tr>
              ) : (
                currentItems.map((tipo, index) => (
                  <tr key={tipo.id || tipo.tipo_id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{indexOfFirstItem + index + 1}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${
                        tipo.activo ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                      }`}>
                        {tipo.activo ? '✓' : '✗'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">{tipo.nombre}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      <div className="max-w-md truncate" title={formatPrecios(tipo.precios)}>
                        {formatPrecios(tipo.precios)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        {puedeEditar && (
                          <button
                            onClick={() => handleEdit(tipo)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                            title="Editar"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {puedeBorrar && (
                          <button
                            onClick={() => handleDelete(tipo)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Eliminar"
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

      {(puedeAdicionar || puedeEditar) && (
        <TipoHabitacionModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
          tipoHabitacion={selectedTipo}
        />
      )}

      {puedeBorrar && (
        <ConfirmDialog
          isOpen={deleteConfirm.isOpen}
          type="danger"
          message={`¿Está seguro de eliminar el tipo de habitación "${deleteConfirm.tipo?.nombre}"?`}
          confirmText="Eliminar"
          cancelText="Cancelar"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteConfirm({ isOpen: false, tipo: null })}
        />
      )}

      <ErrorModal
        isOpen={errorModal.isOpen}
        onClose={() => setErrorModal({ isOpen: false, message: '' })}
        title="Error"
        message={errorModal.message}
      />
    </div>
  );
};

export default TipoHabitacionList;