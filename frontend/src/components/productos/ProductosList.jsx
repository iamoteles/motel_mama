import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, ChevronLeft, ChevronRight, Package, Shield } from 'lucide-react';
import ProductoService from '../../services/ProductoService';
import ProductosModal from './ProductosModal';
import ErrorModal from '../common/ErrorModal';
import ConfirmDialog from '../common/ConfirmDialog';
import { usePermisos } from '../../hooks/usePermisos';

const ProductosList = () => {
  const permisos = usePermisos('productos');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  const puedeAdicionar = permisos.includes('adicionar');
  const puedeBorrar = permisos.includes('borrar');

  const [productos, setProductos] = useState([]);
  const [filteredProductos, setFilteredProductos] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedProducto, setSelectedProducto] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' });
  
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    producto: null
  });
  
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    if (puedeListar) {
      loadProductos();
    }
  }, [puedeListar]);

  useEffect(() => {
    filterProductos();
  }, [searchTerm, productos]);

  const loadProductos = async () => {
    setIsLoading(true);
    const result = await ProductoService.getProductos(0, 100);
    
    if (result.success) {
      setProductos(result.data);
      setTotalItems(result.data.length);
    } else {
      setErrorModal({
        isOpen: true,
        message: result.error
      });
    }
    setIsLoading(false);
  };

  const filterProductos = () => {
    if (!searchTerm) {
      setFilteredProductos(productos);
      setTotalItems(productos.length);
    } else {
      const filtered = productos.filter(p => 
        p.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredProductos(filtered);
      setTotalItems(filtered.length);
      setCurrentPage(1);
    }
  };

  const handleAdd = () => {
    setSelectedProducto(null);
    setShowModal(true);
  };

  const handleEdit = (producto) => {
    setSelectedProducto(producto);
    setShowModal(true);
  };

  const handleDelete = (producto) => {
    setDeleteConfirm({
      isOpen: true,
      producto: producto
    });
  };

  const confirmDelete = async () => {
    const producto = deleteConfirm.producto;
    setDeleteConfirm({ isOpen: false, producto: null });

    const id = producto.id || producto.producto_id;
    const result = await ProductoService.deleteProducto(id);
    
    if (result.success) {
      loadProductos();
    } else {
      setErrorModal({
        isOpen: true,
        message: result.error
      });
    }
  };

  const handleSave = async (productoData) => {
    setIsLoading(true);
    let result;
    
    if (selectedProducto && selectedProducto.id) {
      result = await ProductoService.updateProducto(selectedProducto.id, productoData);
    } else {
      result = await ProductoService.createProducto(productoData);
    }
    
    if (result.success) {
      setShowModal(false);
      setSelectedProducto(null);
      loadProductos();
    } else {
      setErrorModal({
        isOpen: true,
        message: `Error ${result.status || ''}: ${result.error}`
      });
    }
    setIsLoading(false);
  };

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

  const getStockStatus = (stock) => {
    if (stock === 0) return { color: 'text-red-600 bg-red-50', text: 'Agotado' };
    if (stock <= 10) return { color: 'text-yellow-600 bg-yellow-50', text: 'Bajo' };
    return { color: 'text-green-600 bg-green-50', text: 'Disponible' };
  };

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver productos.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Productos</h1>
        <p className="text-gray-600">Gestión de productos e inventario</p>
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
            Nuevo Producto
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
                <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border-b">Precio</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border-b">IVA</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border-b">Cantidad</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border-b">Stock</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Estado Stock</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center text-gray-500">
                    No se encontraron productos
                  </td>
                </tr>
              ) : (
                currentItems.map((producto, index) => {
                  const stockStatus = getStockStatus(producto.stock);
                  return (
                    <tr key={producto.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">{indexOfFirstItem + index + 1}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${
                          producto.activo ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                        }`}>
                          {producto.activo ? '✓' : '✗'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium">{producto.nombre}</td>
                      <td className="px-4 py-3 text-sm text-right">${parseFloat(producto.precio).toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm text-right">{producto.iva || 0}</td>
                      <td className="px-4 py-3 text-sm text-right">{producto.cantidad || 0}</td>
                      <td className="px-4 py-3 text-sm text-right font-semibold">{producto.stock || 0}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${stockStatus.color}`}>
                          {stockStatus.text}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          {puedeEditar && (
                            <button
                              onClick={() => handleEdit(producto)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                              title="Editar"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}
                          {puedeBorrar && (
                            <button
                              onClick={() => handleDelete(producto)}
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
        <ProductosModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
          producto={selectedProducto}
        />
      )}

      {puedeBorrar && (
        <ConfirmDialog
          isOpen={deleteConfirm.isOpen}
          type="danger"
          message={`¿Está seguro de eliminar el producto "${deleteConfirm.producto?.nombre}"?`}
          confirmText="Eliminar"
          cancelText="Cancelar"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteConfirm({ isOpen: false, producto: null })}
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

export default ProductosList;