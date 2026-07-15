// AlimentarProductosList.jsx
import React, { useState, useEffect } from 'react';
import { Plus, Search, ChevronLeft, ChevronRight, Package } from 'lucide-react';
import AlimentarProductosModal from './AlimentarProductosModal';
import AlimentarProductosService from '../../services/AlimentarProductosService';
import { usePermisos } from '../../hooks/usePermisos';
import { useArqueo } from '../../context/ArqueoContext';

const AlimentarProductosList = () => {
  const permisos = usePermisos('sacar_stock');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  
  const [productos, setProductos] = useState([]);
  const [filteredProductos, setFilteredProductos] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { arqueoActivo: numeroArqueo, loading: loadingArqueo } = useArqueo(); // 🆕
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    if (!loadingArqueo && numeroArqueo) {
      loadProductos(); // 🆕 valida arqueo (del contexto) antes de listar
    }
  }, [loadingArqueo, numeroArqueo]);

  useEffect(() => {
    filterProductos();
  }, [searchTerm, productos]);

  const loadProductos = async () => {
    setIsLoading(true);
    try {
      const result = await AlimentarProductosService.getProductosPorArqueo(numeroArqueo);
      
      if (result.success && Array.isArray(result.data)) {
        setProductos(result.data);
        setTotalItems(result.data.length);
      } else {
        console.error('Error al cargar productos:', result.error);
        setProductos([]);
        setTotalItems(0);
      }
    } catch (error) {
      console.error('Error al cargar productos:', error);
      setProductos([]);
      setTotalItems(0);
    } finally {
      setIsLoading(false);
    }
  };

  const filterProductos = () => {
    if (!searchTerm) {
      setFilteredProductos(productos);
      setTotalItems(productos.length);
    } else {
      const filtered = productos.filter(p => 
        p.nombre_producto?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredProductos(filtered);
      setTotalItems(filtered.length);
      setCurrentPage(1);
    }
  };

  const handleSaveComplete = () => {
    loadProductos();
  };

  // Paginación
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredProductos.slice(indexOfFirstItem, indexOfLastItem);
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
    return date.toLocaleDateString('es-CO', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver las habitaciones.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Alimentar Productos</h1>
          <p className="text-gray-600">Transferir stock a cantidad disponible para venta</p>
        </div>
        {numeroArqueo && (
          <div className="bg-purple-100 text-purple-800 px-4 py-2 rounded-lg font-semibold flex items-center">
            Arqueo: {numeroArqueo}
          </div>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nombre de producto..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-purple-500 focus:outline-none"
          />
        </div>
        {puedeEditar && (          
          <button
            onClick={() => setShowModal(true)}
            disabled={!numeroArqueo}
            title={!numeroArqueo ? 'No hay un arqueo activo' : undefined}
            className="flex items-center justify-center gap-2 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold whitespace-nowrap disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <Plus className="w-5 h-5" />
            Alimentar Productos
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
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Producto</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Cantidad</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-4 py-8 text-center text-gray-500">
                    {numeroArqueo 
                      ? 'No hay productos alimentados en este arqueo'
                      : 'No hay número de arqueo activo'
                    }
                  </td>
                </tr>
              ) : (
                currentItems.map((producto, index) => (
                  <tr key={index} className="border-b hover:bg-purple-50">
                    <td className="px-4 py-3 text-sm">{indexOfFirstItem + index + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                          <Package className="w-5 h-5 text-purple-600" />
                        </div>
                        <span className="font-medium text-gray-800">
                          {producto.nombre_producto || 'Producto'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-purple-100 text-purple-800">
                        {producto.cantidad_stock} unidades
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {formatDate(producto.fecha_creacion)}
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
            className="px-3 py-1 border border-gray-300 rounded-lg focus:border-purple-500 focus:outline-none"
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

      {/* Total */}
      {productos.length > 0 && (
        <div className="mt-4 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg px-6 py-4">
          <div className="flex justify-between items-center">
            <span className="text-lg font-bold text-gray-800">Total productos alimentados:</span>
            <span className="text-2xl font-bold text-purple-600">
              {productos.reduce((sum, p) => sum + (p.cantidad_stock || 0), 0)} unidades
            </span>
          </div>
        </div>
      )}

      {/* Modal */}
      <AlimentarProductosModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSaveComplete={handleSaveComplete}
      />
    </div>
  );
};

export default AlimentarProductosList;