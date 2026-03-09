import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import EmpleadoService from '../../services/EmpleadoService';
import EmpleadosModal from './EmpleadosModal';
import ErrorModal from '../common/ErrorModal';
import ConfirmDialog from '../common/ConfirmDialog';
import { usePermisos } from '../../hooks/usePermisos';

const EmpleadosList = () => {
  const [empleados, setEmpleados] = useState([]);
  const [filteredEmpleados, setFilteredEmpleados] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedEmpleado, setSelectedEmpleado] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' });
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    producto: null
  });

  // Permisos
  const permisos = usePermisos('empleados');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  const puedeAdicionar = permisos.includes('adicionar');
  const puedeBorrar = permisos.includes('borrar');

  // Si no puede listar, mostramos mensaje y nada más
  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver empleados.</p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    loadEmpleados();
  }, []);

  useEffect(() => {
    filterEmpleados();
  }, [searchTerm, empleados]);

  const loadEmpleados = async () => {
    setIsLoading(true);
    const result = await EmpleadoService.getEmpleados(0, 100);
    
    if (result.success) {
      setEmpleados(result.data);
      setTotalItems(result.data.length);
    } else {
      setErrorModal({
        isOpen: true,
        message: result.error
      });
    }
    setIsLoading(false);
  };

  const filterEmpleados = () => {
    if (!searchTerm) {
      setFilteredEmpleados(empleados);
      setTotalItems(empleados.length);
    } else {
      const filtered = empleados.filter(e => 
        e.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.direccion?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.telefono?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredEmpleados(filtered);
      setTotalItems(filtered.length);
      setCurrentPage(1);
    }
  };

  const handleAdd = () => {
    if (!puedeAdicionar) return;
    setSelectedEmpleado(null);
    setShowModal(true);
  };

  const handleEdit = (empleado) => {
    setSelectedEmpleado(empleado);
    setShowModal(true);
  };

  /*const handleDelete = async (empleado) => {
    if (window.confirm(`¿Está seguro de eliminar al empleado "${empleado.nombre}"?`)) {
      const id = empleado.id || empleado.empleado_id;
      const result = await EmpleadoService.deleteEmpleado(id);
      
      if (result.success) {
        loadEmpleados();
      } else {
        setErrorModal({
          isOpen: true,
          message: result.error
        });
      }
    }
  };*/

  //
  const handleDelete = (empleado) => {
    setDeleteConfirm({
      isOpen: true,
      empleado: empleado
    });
  };

  const confirmDelete = async () => {
    const empleado = deleteConfirm.empleado;
    setDeleteConfirm({ isOpen: false, empleado: null });

    const id = empleado.id || empleado.empleado_id;
    const result = await EmpleadoService.deleteEmpleado(id);
    
    if (result.success) {
      loadEmpleados();
    } else {
      setErrorModal({
        isOpen: true,
        message: result.error
      });
    }
  };
  //

  const handleSave = async (empleadoData) => {
    setIsLoading(true);
    let result;
    
    if (selectedEmpleado && selectedEmpleado.id) {
      result = await EmpleadoService.updateEmpleado(selectedEmpleado.id, empleadoData);
    } else {
      result = await EmpleadoService.createEmpleado(empleadoData);
    }
    
    if (result.success) {
      setShowModal(false);
      setSelectedEmpleado(null);
      loadEmpleados();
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
  const currentItems = filteredEmpleados.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(parseInt(e.target.value));
    setCurrentPage(1);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CO');
  };

  return (
    <div className="h-full flex flex-col bg-white p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Empleados</h1>
        <p className="text-gray-600">Gestión de empleados del sistema</p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, dirección o teléfono..."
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
            Nuevo Empleado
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
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Activo</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Nombre</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Dirección</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Teléfono</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Fecha Creación</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-gray-500">
                    No se encontraron empleados
                  </td>
                </tr>
              ) : (
                currentItems.map((empleado, index) => (
                  <tr key={empleado.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{indexOfFirstItem + index + 1}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${
                        empleado.activo ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                      }`}>
                        {empleado.activo ? '✓' : '✗'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">{empleado.nombre}</td>
                    <td className="px-4 py-3 text-sm">{empleado.direccion}</td>
                    <td className="px-4 py-3 text-sm">{empleado.telefono}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{formatDate(empleado.fecha_creacion)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        {puedeEditar && (
                          <button
                            onClick={() => handleEdit(empleado)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                            title="Editar"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {puedeBorrar && (
                          <button
                            onClick={() => handleDelete(empleado)}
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

      {/* Modal */}
      {(puedeAdicionar || puedeEditar) && (
        <EmpleadosModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
          empleado={selectedEmpleado}
        />
      )}

      {/* Error Modal */}
      <ErrorModal
        isOpen={errorModal.isOpen}
        onClose={() => setErrorModal({ isOpen: false, message: '' })}
        title="Error"
        message={errorModal.message}
      />

      {/* Modal de confirmación de eliminación */}
      {puedeBorrar && (
        <ConfirmDialog
          isOpen={deleteConfirm.isOpen}
          type="danger"
          message={`¿Está seguro de eliminar el empleado "${deleteConfirm.empleado?.nombre}"?`}
          confirmText="Eliminar"
          cancelText="Cancelar"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteConfirm({ isOpen: false, empleado: null })}
        />
      )}
    </div>
  );
};

export default EmpleadosList;