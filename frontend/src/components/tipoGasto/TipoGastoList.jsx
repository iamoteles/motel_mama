// src/components/tipoGasto/TipoGastoList.jsx
import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, ChevronLeft, ChevronRight, Power } from 'lucide-react';
import TipoGastoService from '../../services/TipoGastoService';
import TipoGastoModal from './TipoGastoModal';
import ErrorModal from '../common/ErrorModal';
import ConfirmDialog from '../common/ConfirmDialog';
import { usePermisos } from '../../hooks/usePermisos';

const TipoGastoList = () => {
const permisos = usePermisos('tipo-gasto');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  const puedeAdicionar = permisos.includes('adicionar');
  const puedeBorrar = permisos.includes('borrar');

  const [tiposGasto, setTiposGasto] = useState([]);
  const [filteredTiposGasto, setFilteredTiposGasto] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedTipoGasto, setSelectedTipoGasto] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' });
  
  const [deleteConfirm, setDeleteConfirm] = useState({
      isOpen: false,
      tipo: null
    });
  
    const [desactConfirm, setDesactConfirm] = useState({
      isOpen: false,
      tipo: null
    });

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    if (puedeListar) {
      loadTiposGasto();
    }
  }, [puedeListar]);

  useEffect(() => {
    filterTiposGasto();
  }, [searchTerm, tiposGasto]);

  const loadTiposGasto = async () => {
    setIsLoading(true);
    const result = await TipoGastoService.getTiposGasto(0, 100);
    console.log("RESULT:", result)
    if (result.success) {
      if (result.data.length > 0) {
      }
      setTiposGasto(result.data);
      setTotalItems(result.data.length);
    } else {
      setErrorModal({
        isOpen: true,
        message: result.error
      });
    }
    setIsLoading(false);
  };

  const filterTiposGasto = () => {
    if (!searchTerm) {
      setFilteredTiposGasto(tiposGasto);
      setTotalItems(tiposGasto.length);
    } else {
      const filtered = tiposGasto.filter(t => 
        t.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredTiposGasto(filtered);
      setTotalItems(filtered.length);
      setCurrentPage(1);
    }
  };

  const handleAdd = () => {
    setSelectedTipoGasto(null);
    setShowModal(true);
  };

  const handleEdit = (tipoGasto) => {
    setSelectedTipoGasto(tipoGasto);
    setShowModal(true);
  };

  /*const handleDelete = async (tipoGasto) => {
    if (window.confirm(`¿Está seguro de eliminar el tipo de gasto "${tipoGasto.nombre}"?`)) {
      const id = tipoGasto.tipo_gasto_id || tipoGasto.id || tipoGasto._id;
      
      if (!id) {
        setErrorModal({
          isOpen: true,
          message: 'Error: No se encontró el ID del tipo de gasto. Campos: ' + Object.keys(tipoGasto).join(', ')
        });
        return;
      }
      
      const result = await TipoGastoService.deleteTipoGasto(id);
      
      if (result.success) {
        loadTiposGasto();
      } else {
        setErrorModal({
          isOpen: true,
          message: result.error
        });
      }
    }
  };*/

  const handleDelete = (tipoGasto) => {
    setDeleteConfirm({
      isOpen: true,
      tipoGasto: tipoGasto
    });
  };

  const confirmDelete = async () => {
    const tipoGasto = deleteConfirm.tipoGasto;
    setDeleteConfirm({ isOpen: false, tipo: null });

    const id = tipoGasto.id;
    const result = await TipoGastoService.deleteTipoGasto(id);
    
    if (result.success) {
      loadTiposGasto();
    } else {
      setErrorModal({
        isOpen: true,
        message: result.error
      });
    }
  };


  /*const handleDesactivar = async (tipoGasto) => {
    if (window.confirm(`¿Está seguro de desactivar el tipo de gasto "${tipoGasto.nombre}"?`)) {
      const id = tipoGasto.tipo_gasto_id || tipoGasto.id || tipoGasto._id;
      
      if (!id) {
        setErrorModal({
          isOpen: true,
          message: 'Error: No se encontró el ID del tipo de gasto'
        });
        return;
      }
      
      const result = await TipoGastoService.desactivarTipoGasto(id);
      
      if (result.success) {
        loadTiposGasto();
      } else {
        setErrorModal({
          isOpen: true,
          message: result.error
        });
      }
    }
  };*/

  const handleDesactivar = (tipoGasto) => {
    setDesactConfirm({
      isOpen: true,
      tipoGasto: tipoGasto
    });
  };

  const confirmDesact = async () => {
    const tipoGasto = desactConfirm.tipoGasto;
    setDesactConfirm({ isOpen: false, tipo: null });

    const id = tipoGasto.id;
    const result = await TipoGastoService.desactivarTipoGasto(id);
    if (result.success) {
      loadTiposGasto();
    } else {
      setErrorModal({
        isOpen: true,
        message: result.ConfirmDialog
      });
    }
  };

  const handleSave = async (tipoGastoData) => {
    setIsLoading(true);
    let result;
    
    if (selectedTipoGasto) {
      const id = selectedTipoGasto.tipo_gasto_id || selectedTipoGasto.id || selectedTipoGasto._id;
      
      if (!id) {
        setErrorModal({
          isOpen: true,
          message: 'Error: No se encontró el ID del tipo de gasto. Campos disponibles: ' + Object.keys(selectedTipoGasto).join(', ')
        });
        setIsLoading(false);
        return;
      }
      
      result = await TipoGastoService.updateTipoGasto(id, tipoGastoData);
    } else {
      result = await TipoGastoService.createTipoGasto(tipoGastoData);
    }
    
    if (result.success) {
      setShowModal(false);
      setSelectedTipoGasto(null);
      loadTiposGasto();
    } else {
      setErrorModal({
        isOpen: true,
        message: `Error ${result.status || ''}: ${result.error}`
      });
    }
    setIsLoading(false);
  };

  // Paginación
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredTiposGasto.slice(indexOfFirstItem, indexOfLastItem);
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
          <p>No tienes permiso para ver los tipos de gastos.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Tipos de Gasto</h1>
        <p className="text-gray-600">Gestión de categorías de gastos</p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nombre..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none"
          />
        </div>
        {puedeAdicionar && (
          <button
            onClick={handleAdd}
            className="flex items-center justify-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold whitespace-nowrap"
          >
            <Plus className="w-5 h-5" />
            Nuevo Tipo de Gasto
          </button>
        )}
      </div>

      {/* Tabla */}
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
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Estado</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Nombre</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-4 py-8 text-center text-gray-500">
                    No se encontraron tipos de gasto
                  </td>
                </tr>
              ) : (
                currentItems.map((tipoGasto, index) => {
                  const id = tipoGasto.tipo_gasto_id || tipoGasto.id || tipoGasto._id;
                  return (
                    <tr key={id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">{indexOfFirstItem + index + 1}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${
                          tipoGasto.activo ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                        }`}>
                          {tipoGasto.activo ? '✓' : '✗'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium">{tipoGasto.nombre}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          {puedeEditar && (
                            <button
                              onClick={() => handleEdit(tipoGasto)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                              title="Editar"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}
                          {puedeEditar && (
                            <button
                              onClick={() => handleDesactivar(tipoGasto)}
                              className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg transition"
                              title="Desactivar"
                              disabled={!tipoGasto.activo}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                          )}
                          {puedeBorrar && (
                            <button
                              onClick={() => handleDelete(tipoGasto)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="Eliminar"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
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
            onChange={handleItemsPerPageChange}
            className="px-3 py-1 border border-gray-300 rounded-lg focus:border-green-500 focus:outline-none"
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
        <TipoGastoModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
          tipoGasto={selectedTipoGasto}
        />
      )}

      {puedeBorrar && (
        <ConfirmDialog
          isOpen={deleteConfirm.isOpen}
          type="danger"
          message={`¿Está seguro de eliminar tipo de gastos "${deleteConfirm.tipoGasto?.nombre}"?`}
          confirmText="Eliminar"
          cancelText="Cancelar"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteConfirm({ isOpen: false, tipo: null })}
        />
      )}

      {puedeEditar && (
        <ConfirmDialog
          isOpen={desactConfirm.isOpen}
          type="danger"
          message={`¿Está seguro de desactivar tipo de gastos "${desactConfirm.tipoGasto?.nombre}"?`}          
          confirmText="Desactivar"
          cancelText="Cancelar"
          onConfirm={confirmDesact}
          onCancel={() => setDesactConfirm({ isOpen: false, tipo: null })}
        />
      )}

      {/* Error Modal */}
      <ErrorModal
        isOpen={errorModal.isOpen}
        onClose={() => setErrorModal({ isOpen: false, message: '' })}
        title="Error"
        message={errorModal.message}
      />
    </div>
  );
};

export default TipoGastoList;