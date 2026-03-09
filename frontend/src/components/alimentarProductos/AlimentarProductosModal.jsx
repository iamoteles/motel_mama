import React, { useEffect, useState } from 'react';
import { X, Save, Search, Trash2, Package } from 'lucide-react';
import ProductoService from '../../services/ProductoService';
import AlimentarProductosService from '../../services/AlimentarProductosService';
import { refreshProducts } from '../../data/products';

const AlimentarProductosModal = ({ isOpen, onClose, onSaveComplete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [availableProducts, setAvailableProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadProducts();
    }
  }, [isOpen]);

  const loadProducts = async () => {
    setIsLoading(true);
    try {
      const response = await ProductoService.getProductosActivos();
      if (response.success) {
        setAvailableProducts(response.data);
      }
    } catch (error) {
      console.error('Error al cargar productos:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredProducts = availableProducts.filter(p => 
    (p.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.id?.toString().includes(searchTerm)) &&
    p.stock > 0 // Solo productos con stock disponible
  );

  const addProduct = (product) => {
    if (product.stock <= 0) {
      alert('Este producto no tiene stock disponible');
      return;
    }

    const existing = selectedProducts.find(p => p.id === product.id);
    if (existing) {
      if (existing.cantidad >= product.stock) {
        alert(`Stock insuficiente. Disponible: ${product.stock}`);
        return;
      }
      setSelectedProducts(selectedProducts.map(p => 
        p.id === product.id ? { ...p, cantidad: p.cantidad + 1 } : p
      ));
    } else {
      setSelectedProducts([...selectedProducts, { 
        ...product, 
        cantidad: 1
      }]);
    }
  };

  const removeProduct = (id) => {
    setSelectedProducts(selectedProducts.filter(p => p.id !== id));
  };

  const updateQuantity = (id, cantidad) => {
    const product = availableProducts.find(p => p.id === id);
    
    if (cantidad < 1) {
      removeProduct(id);
      return;
    }

    if (product && cantidad > product.stock) {
      alert(`Stock insuficiente. Disponible: ${product.stock}`);
      return;
    }

    setSelectedProducts(selectedProducts.map(p => 
      p.id === id ? { ...p, cantidad } : p
    ));
  };

  const handleSaveAll = async () => {
    if (selectedProducts.length === 0) {
      alert('Debe seleccionar al menos un producto');
      return;
    }

    setIsSaving(true);

    try {
      const arqueoActual = AlimentarProductosService.getNumeroArqueo();
      
      if (!arqueoActual) {
        alert('No hay número de arqueo activo');
        setIsSaving(false);
        return;
      }

      // Procesar cada producto
      for (const producto of selectedProducts) {

        // 1. Reducir stock
        const stockResult = await AlimentarProductosService.reducirStock(
          producto.id, 
          producto.cantidad
        );
        
        if (!stockResult.success) {
          console.error(`Error al reducir stock del producto ${producto.nombre}`);
          continue;
        }

        // 2. Agregar cantidad
        const cantidadResult = await AlimentarProductosService.agregarCantidad(
          producto.id, 
          producto.cantidad
        );
        
        if (!cantidadResult.success) {
          console.error(`Error al agregar cantidad del producto ${producto.nombre}`);
          continue;
        }

        // 3. Registrar en alimentar-productos
        const alimentacionData = {
          id_producto: producto.id,
          cantidad_stock: producto.cantidad,
          arqueo: arqueoActual
        };

        const registroResult = await AlimentarProductosService.createAlimentacion(alimentacionData);
        
        if (!registroResult.success) {
          console.error(`Error al registrar alimentación del producto ${producto.nombre}`);
        }
      }

      await refreshProducts(); // ✅ Refresca productosS

      // Limpiar y cerrar
      setSelectedProducts([]);
      setSearchTerm('');
      alert('Productos alimentados exitosamente');
      onSaveComplete();
      onClose();

    } catch (error) {
      console.error('Error al procesar alimentación:', error);
      alert('Error al procesar la alimentación de productos');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60]">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-4 rounded-t-xl">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Package className="w-6 h-6" />
              <h2 className="text-xl font-bold">Alimentar Productos (Stock → Cantidad)</h2>
            </div>
            <button 
              onClick={onClose}
              className="hover:bg-white/20 rounded p-1 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Panel izquierdo - Productos disponibles */}
          <div className="w-1/2 border-r-2 border-gray-300 flex flex-col">
            <div className="p-4 bg-gray-50 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar producto..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-purple-500 focus:outline-none"
                />
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">Cargando productos...</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-200 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left border">Código</th>
                      <th className="px-3 py-2 text-left border">Descripción</th>
                      <th className="px-3 py-2 text-right border">Precio</th>
                      <th className="px-3 py-2 text-right border">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="text-center py-8 text-gray-400">
                          No hay productos con stock disponible
                        </td>
                      </tr>
                    ) : (
                      filteredProducts.map(product => (
                        <tr 
                          key={product.id} 
                          onClick={() => addProduct(product)}
                          className={`border hover:bg-purple-50 cursor-pointer transition-colors ${product.stock <= 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          <td className="px-3 py-2 border font-semibold">{product.id}</td>
                          <td className="px-3 py-2 border">{product.nombre}</td>
                          <td className="px-3 py-2 border text-right">${product.precio?.toLocaleString()}</td>
                          <td className="px-3 py-2 border text-right">
                            <span className={`font-semibold ${product.stock <= 10 ? 'text-red-600' : 'text-blue-600'}`}>
                              {product.stock || 0}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Panel derecho - Productos seleccionados */}
          <div className="w-1/2 flex flex-col">
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-200 sticky top-0">
                  <tr>
                    <th className="px-2 py-2 text-left border">Código</th>
                    <th className="px-2 py-2 text-left border">Descripción</th>
                    <th className="px-2 py-2 text-center border">Cantidad</th>
                    <th className="px-2 py-2 text-right border">Stock</th>
                    <th className="px-2 py-2 border"></th>
                  </tr>
                </thead>
                <tbody>
                  {selectedProducts.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-8 text-gray-400">
                        No hay productos seleccionados
                      </td>
                    </tr>
                  ) : (
                    selectedProducts.map(product => (
                      <tr key={product.id} className="border hover:bg-gray-50">
                        <td className="px-2 py-2 border font-semibold">{product.id}</td>
                        <td className="px-2 py-2 border">{product.nombre}</td>
                        <td className="px-2 py-2 border text-center">
                          <input
                            type="number"
                            min="1"
                            max={product.stock}
                            value={product.cantidad}
                            onChange={(e) => updateQuantity(product.id, parseInt(e.target.value) || 1)}
                            className="w-20 px-2 py-1 border rounded text-center focus:border-purple-500 focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-2 border text-right">
                          <span className="text-blue-600">{product.stock}</span>
                          <span className="text-red-600 font-semibold"> → {product.stock - product.cantidad}</span>
                        </td>
                        <td className="px-2 py-2 border text-center">
                          <button
                            onClick={() => removeProduct(product.id)}
                            className="p-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Info box */}
            <div className="border-t-4 border-purple-600 bg-purple-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-gray-700">
                  Productos seleccionados:
                </span>
                <span className="text-2xl font-bold text-purple-600">
                  {selectedProducts.length}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t-2 border-gray-300 p-4 flex gap-3 bg-gray-50">
          <button
            onClick={onClose}
            disabled={isSaving}
            className="px-6 py-3 bg-gray-300 hover:bg-gray-400 rounded-lg font-semibold transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleSaveAll}
            disabled={selectedProducts.length === 0 || isSaving}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-bold text-lg disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            <Save className="w-5 h-5" />
            {isSaving ? 'Procesando...' : 'ALIMENTAR PRODUCTOS (STOCK → CANTIDAD)'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AlimentarProductosModal;