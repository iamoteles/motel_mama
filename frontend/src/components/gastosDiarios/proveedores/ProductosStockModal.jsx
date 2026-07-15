import React, { useEffect, useState } from 'react';
import Select from 'react-select';
import { X, Save, Search, Trash2, Package } from 'lucide-react';
import ProveedorService from '../../../services/ProveedorService';
import ProductoService from '../../../services/ProductoService';
import GastosProveedoresService from '../../../services/GastosProveedoresService';
import { useModal } from '../../common/ModalComponents';
import { useArqueo } from '../../../context/ArqueoContext';

// Modal de selección de productos para agregar stock
const ProductosStockModal = ({ isOpen, onClose, onSaveComplete, formData }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [availableProducts, setAvailableProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // ✅ Hook de modales del sistema existente
  const { showAlert, ModalComponents } = useModal();
  const { arqueoActivo } = useArqueo(); // 🆕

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
    p.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.id?.toString().includes(searchTerm)
  );

  const addProduct = (product) => {
    const existing = selectedProducts.find(p => p.id === product.id);
    if (existing) {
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
    if (cantidad < 1) {
      removeProduct(id);
      return;
    }
    setSelectedProducts(selectedProducts.map(p => 
      p.id === id ? { ...p, cantidad } : p
    ));
  };

  const handleSaveAll = async () => {
    if (selectedProducts.length === 0) {
      showAlert('Error', 'Debe seleccionar al menos un producto', 'error');
      return;
    }

    if (!arqueoActivo) { // 🆕 validar arqueo antes de guardar (antes defaulteaba a 1 silenciosamente)
      showAlert('Error', 'No hay un arqueo activo. No se puede guardar el gasto.', 'error');
      return;
    }

    setIsSaving(true);

    try {
      // 1. Body nuevo para el endpoint /con-productos
      const payload = {
        id_proveedor: formData.id_proveedor.value || formData.id_proveedor,
        factura: formData.factura,
        monto: parseFloat(formData.monto),
        credito: parseFloat(formData.credito || 0),
        arqueo: arqueoActivo,
        productos: selectedProducts.map(p => ({
          code: String(p.id),
          description: p.nombre,
          quantity: p.cantidad
        }))
      };

      // 2. Llamada al nuevo endpoint
      const gastoResult = await GastosProveedoresService.createGastoConProductos(payload);

      if (!gastoResult.success) {
        showAlert('Error', `Error al guardar gasto: ${gastoResult.error}`, 'error');
        setIsSaving(false);
        return;
      }

      // 3. Agregar stock
      for (const producto of selectedProducts) {
        const stockResult = await ProductoService.agregarStock(producto.id, producto.cantidad);
        if (!stockResult.success) {
          console.error(`Error al agregar stock al producto ${producto.nombre}`);
        }
      }

      // 4. Cierre limpio y mostrar éxito
      setSelectedProducts([]);
      setSearchTerm('');
      
      showAlert('Éxito', 'Gasto y productos guardados exitosamente', 'success');
      
      // Ejecutar después de un pequeño delay para que se vea el modal
      setTimeout(() => {
        onSaveComplete();
      }, 1500);

    } catch (error) {
      console.error('Error al procesar:', error);
      showAlert('Error', 'Error al guardar el gasto y productos', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60]">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col">
          {/* Header */}
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white p-4 rounded-t-xl">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Package className="w-6 h-6" />
                <h2 className="text-xl font-bold">Agregar Productos al Stock</h2>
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
                    className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none"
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
                        <th className="px-3 py-2 text-right border">Stock Actual</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan="4" className="text-center py-8 text-gray-400">
                            No hay productos disponibles
                          </td>
                        </tr>
                      ) : (
                        filteredProducts.map(product => (
                          <tr 
                            key={product.id} 
                            onClick={() => addProduct(product)}
                            className="border hover:bg-green-50 cursor-pointer transition-colors"
                          >
                            <td className="px-3 py-2 border font-semibold">{product.id}</td>
                            <td className="px-3 py-2 border">{product.nombre}</td>
                            <td className="px-3 py-2 border text-right">${product.precio?.toLocaleString()}</td>
                            <td className="px-3 py-2 border text-right">
                              <span className="font-semibold text-gray-600">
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
            <div className="w-1/2 flex flex-col bg-blue-50">
              <div className="p-4 bg-blue-100 border-b border-blue-300">
                <h3 className="text-lg font-bold text-blue-800">Productos Seleccionados</h3>
              </div>
              
              <div className="flex-1 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-blue-200 sticky top-0">
                    <tr>
                      <th className="px-2 py-2 text-left border">Código</th>
                      <th className="px-2 py-2 text-left border">Descripción</th>
                      <th className="px-2 py-2 text-center border">Cantidad</th>
                      <th className="px-2 py-2 text-right border">Stock Actual</th>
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
                              value={product.cantidad}
                              onChange={(e) => updateQuantity(product.id, parseInt(e.target.value) || 1)}
                              className="w-20 px-2 py-1 border rounded text-center focus:border-green-500 focus:outline-none"
                            />
                          </td>
                          <td className="px-2 py-2 border text-right">
                            <span className="text-gray-600">{product.stock || 0}</span>
                            <span className="text-green-600 font-semibold"> → {(product.stock || 0) + product.cantidad}</span>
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
              <div className="border-t-4 border-green-600 bg-green-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-gray-700">
                    Productos seleccionados:
                  </span>
                  <span className="text-2xl font-bold text-green-600">
                    {selectedProducts.length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer con botones */}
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
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-bold text-lg disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              <Save className="w-5 h-5" />
              {isSaving ? 'Guardando...' : 'GUARDAR Y AGREGAR AL STOCK'}
            </button>
          </div>
        </div>
      </div>

      {/* ✅ Modales del sistema */}
      <ModalComponents />
    </>
  );
};

// Modal principal de proveedores
const ProveedoresModal = ({ isOpen, onClose, onSave, disponible = 0 }) => {
  const [options, setOptions] = useState([]);
  const [form, setForm] = useState({ 
    id_proveedor: '', 
    factura: '', 
    monto: '', 
    credito: ''
  });
  const [isProductosModalOpen, setIsProductosModalOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      const res = await ProveedorService.getProveedoresActivos();
      if (res.success)
        setOptions(res.data.map(p => ({ value: p.id, label: p.nombre })));
    };
    if (isOpen) {
      load();
    }
  }, [isOpen]);

  const handleSave = () => {
    if (!form.id_proveedor) { 
      alert('Debe seleccionar un proveedor'); 
      return; 
    }
    const monto = parseFloat(form.monto || 0);
    if (monto > disponible) {
      setError(`Monto no puede superar el disponible: $${disponible.toLocaleString()}`);
      return;
    }
    setError('');
    setIsProductosModalOpen(true);
  };

  const handleSaveComplete = () => {
    setForm({ id_proveedor: '', factura: '', monto: '', credito: '' });
    setIsProductosModalOpen(false);
    onSave();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Agregar Gasto Proveedor</h2>
            <button onClick={onClose}><X /></button>
          </div>

          <div className="mb-3 text-sm">
            <span className="text-gray-600">Disponible: </span>
            <span className="font-semibold text-green-700">${disponible.toLocaleString()}</span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1">Proveedor *</label>
              <Select
                options={options}
                value={form.id_proveedor}
                onChange={opt => setForm({ ...form, id_proveedor: opt })}
                placeholder="Buscar proveedor..."
              />
            </div>
            <input
              className="w-full px-4 py-2 border rounded-lg"
              placeholder="Factura"
              value={form.factura}
              onChange={e => setForm({ ...form, factura: e.target.value })}
            />
            <input
              className="w-full px-4 py-2 border rounded-lg"
              placeholder="Valor $"
              type="number"
              value={form.monto}
              onChange={e => setForm({ ...form, monto: e.target.value })}
            />
            <input
              className="w-full px-4 py-2 border rounded-lg"
              placeholder="Crédito $"
              type="number"
              value={form.credito}
              onChange={e => setForm({ ...form, credito: e.target.value })}
            />
          </div>

          {error && <p className="text-red-600 text-sm mt-2">{error}</p>}

          <div className="flex justify-end gap-2 mt-6">
            <button onClick={onClose} className="px-4 py-2 bg-gray-300 rounded-lg">Cancelar</button>
            <button
              onClick={handleSave}
              disabled={parseFloat(form.monto||0) > disponible}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> Guardar
            </button>
          </div>
        </div>
      </div>

      <ProductosStockModal
        isOpen={isProductosModalOpen}
        onClose={() => setIsProductosModalOpen(false)}
        onSaveComplete={handleSaveComplete}
        formData={form}
      />
    </>
  );
};

export default ProveedoresModal;