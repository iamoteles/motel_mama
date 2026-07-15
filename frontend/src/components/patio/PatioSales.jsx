import React, { useState, useEffect } from 'react';
import { X, Trash2, Search, ChevronRight, ChevronLeft, AlertCircle, CheckCircle, Info } from 'lucide-react';
import { getAvailableProducts, refreshProducts } from '../../data/products';
import { useAppContext } from '../../context/AppContext';
import ProductoService from '../../services/ProductoService';
import PatioService from '../../services/PatioService';
import ErrorModal from '../common/ErrorModal';
import ConfirmDialog from '../common/ConfirmDialog';
import { usePermisos } from '../../hooks/usePermisos';
import { useArqueo } from '../../context/ArqueoContext';

// Componente de Alerta mejorado
const Alert = ({ type = 'info', message, onClose }) => {
  const styles = {
    success: {
      bg: 'bg-green-50 border-green-500',
      text: 'text-green-800',
      icon: <CheckCircle className="w-5 h-5 text-green-500" />
    },
    error: {
      bg: 'bg-red-50 border-red-500',
      text: 'text-red-800',
      icon: <AlertCircle className="w-5 h-5 text-red-500" />
    },
    warning: {
      bg: 'bg-yellow-50 border-yellow-500',
      text: 'text-yellow-800',
      icon: <AlertCircle className="w-5 h-5 text-yellow-500" />
    },
    info: {
      bg: 'bg-blue-50 border-blue-500',
      text: 'text-blue-800',
      icon: <Info className="w-5 h-5 text-blue-500" />
    }
  };

  const style = styles[type] || styles.info;

  return (
    <div className={`fixed top-4 right-4 z-50 ${style.bg} border-l-4 p-4 rounded-lg shadow-lg max-w-md animate-slide-in`}>
      <div className="flex items-start gap-3">
        {style.icon}
        <div className="flex-1">
          <p className={`${style.text} font-medium`}>{message}</p>
        </div>
        <button onClick={onClose} className={`${style.text} hover:opacity-70`}>
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

const PatioSales = () => {
  const permisos = usePermisos('patio');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  
  const { setCurrentPage } = useAppContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [availableProducts, setAvailableProducts] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' });
  const { arqueoActivo: numeroArqueo, loading: loadingArqueo } = useArqueo(); // 🆕
  
  // Estados para el panel de ventas
  const [ventas, setVentas] = useState([]);
  const [isLoadingVentas, setIsLoadingVentas] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  
  // Estados para alertas y confirmación
  const [alert, setAlert] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ 
    isOpen: false, 
    message: '', 
    onConfirm: null,
    type: 'warning'
  });

  useEffect(() => {
    loadProducts();
  }, []);

  // 🆕 Validar arqueo (desde el contexto) y cargar ventas cuando esté disponible
  useEffect(() => {
    if (loadingArqueo) return;
    if (!numeroArqueo) {
      setErrorModal({
        isOpen: true,
        message: 'No hay número de arqueo activo. Configure el arqueo antes de realizar ventas.'
      });
      return;
    }
    loadVentas();
  }, [loadingArqueo, numeroArqueo]);

  const showAlert = (type, message, duration = 3000) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), duration);
  };

  const showConfirm = (message, onConfirm, type = 'warning') => {
    setConfirmDialog({ isOpen: true, message, onConfirm, type });
  };

  const closeConfirm = () => {
    setConfirmDialog({ isOpen: false, message: '', onConfirm: null, type: 'warning' });
  };

  const loadVentas = async () => {
    setIsLoadingVentas(true);
    try {
      const result = await PatioService.getVentasPorArqueo(numeroArqueo);
      if (result.success && Array.isArray(result.data)) {
        setVentas(result.data);
      } else {
        setVentas([]);
      }
    } catch (error) {
      console.error('Error al cargar ventas:', error);
      setVentas([]);
    } finally {
      setIsLoadingVentas(false);
    }
  };

  const loadProducts = async () => {
    setIsLoadingProducts(true);
    const products = await getAvailableProducts();
    setAvailableProducts(products);
    setIsLoadingProducts(false);
  };

  const filteredProducts = availableProducts.filter(p => 
    (p.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.code?.includes(searchTerm)) &&
    p.cantidad > 0
  );

  const addProduct = (product) => {
    if (product.cantidad <= 0) {
      showAlert('error', 'Producto sin cantidad disponible');
      return;
    }

    const existing = selectedProducts.find(p => p.code === product.code);
    if (existing) {
      if (existing.cantidad >= product.cantidad) {
        showAlert('warning', `Cantidad insuficiente. Disponible: ${product.cantidad}`);
        return;
      }
      setSelectedProducts(selectedProducts.map(p => 
        p.code === product.code ? { ...p, cantidad: p.cantidad + 1, total: p.price * (p.cantidad + 1) } : p
      ));
    } else {
      setSelectedProducts([...selectedProducts, { 
        ...product, 
        cantidad: 1,
        total: product.price 
      }]);
    }
  };

  const removeProduct = (code) => {
    setSelectedProducts(selectedProducts.filter(p => p.code !== code));
  };

  const updateQuantity = (code, cantidad) => {
    const product = availableProducts.find(p => p.code === code);
    
    if (cantidad < 1) {
      removeProduct(code);
      return;
    }

    if (product && cantidad > product.cantidad) {
      showAlert('warning', `Cantidad insuficiente. Disponible: ${product.cantidad}`);
      return;
    }

    setSelectedProducts(selectedProducts.map(p => 
      p.code === code ? { 
        ...p, 
        cantidad,
        total: p.price * cantidad 
      } : p
    ));
  };

  const totalPatio = selectedProducts.reduce((sum, p) => sum + p.total, 0);

  const handleSave = async () => {
    if (selectedProducts.length === 0) {
      showAlert('warning', 'Debe agregar al menos un producto');
      return;
    }

    if (!numeroArqueo) {
      setErrorModal({
        isOpen: true,
        message: 'No hay número de arqueo activo. Configure el arqueo antes de realizar ventas.'
      });
      return;
    }

    showConfirm(
      '¿Desea guardar esta venta?', 
      async () => {
        closeConfirm();
        setIsSaving(true);

        try {
          const resultPatio = await PatioService.createVentaPatioCompleta(selectedProducts, numeroArqueo);
          
          if (!resultPatio.success) {
            setErrorModal({
              isOpen: true,
              message: `Error al guardar venta: ${resultPatio.error}`
            });
            setIsSaving(false);
            return;
          }

          for (const product of selectedProducts) {
            const result = await ProductoService.descontarCantidad(product.code, product.cantidad);
            if (!result.success) {
              console.error(`Error al descontar cantidad del producto ${product.description}`);
            }
          }

          await refreshProducts();
          await loadProducts();
          await loadVentas();

          showAlert('success', 'Venta guardada exitosamente');
          setSelectedProducts([]);
          setSearchTerm('');

        } catch (error) {
          console.error('Error al guardar venta:', error);
          setErrorModal({
            isOpen: true,
            message: 'Error al procesar la venta. Por favor intente nuevamente.'
          });
        } finally {
          setIsSaving(false);
        }
      },
      'warning'
    );
  };

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver ventas en patio.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Alertas */}
      {alert && (
        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert(null)}
        />
      )}

      {/* Diálogo de confirmación reutilizable */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        type={confirmDialog.type}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm}
        onCancel={closeConfirm}
      />

      {/* Header */}
      <div className="bg-white border-b-4 border-gray-800 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">PRODUCTOS PATIO</h1>
          {numeroArqueo && (
            <div className="bg-blue-100 text-blue-800 px-4 py-2 rounded-lg font-semibold">
              Arqueo: {numeroArqueo}
            </div>
          )}
        </div>
      </div>

      {/* Contenido principal con panel lateral */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Contenido principal */}
        <div className={`flex flex-1 overflow-hidden transition-all duration-300 ${isPanelOpen ? 'mr-80' : 'mr-0'}`}>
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
                  className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              {isLoadingProducts ? (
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
                      <th className="px-3 py-2 text-right border">Disponible</th>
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
                          key={product.code} 
                          onClick={() => addProduct(product)}
                          className={`border hover:bg-blue-50 cursor-pointer ${product.cantidad <= 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          <td className="px-3 py-2 border">{product.code}</td>
                          <td className="px-3 py-2 border">{product.description}</td>
                          <td className="px-3 py-2 border text-right">${product.price.toLocaleString()}</td>
                          <td className="px-3 py-2 border text-right">
                            <span className={`font-semibold ${product.cantidad <= 10 ? 'text-red-600' : 'text-green-600'}`}>
                              {product.cantidad}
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
                    <th className="px-2 py-2 text-center border">Cdad</th>
                    <th className="px-2 py-2 text-right border">V. Unitario</th>
                    <th className="px-2 py-2 text-right border">V. Total</th>
                    <th className="px-2 py-2 border"></th>
                  </tr>
                </thead>
                <tbody>
                  {selectedProducts.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-8 text-gray-400">
                        No hay productos seleccionados
                      </td>
                    </tr>
                  ) : (
                    selectedProducts.map(product => (
                      <tr key={product.code} className="border hover:bg-gray-50">
                        <td className="px-2 py-2 border font-semibold">{product.code}</td>
                        <td className="px-2 py-2 border">{product.description}</td>
                        <td className="px-2 py-2 border text-center">
                          <input
                            type="number"
                            min="1"
                            max={product.cantidad}
                            value={product.cantidad}
                            onChange={(e) => updateQuantity(product.code, parseInt(e.target.value) || 1)}
                            className="w-16 px-2 py-1 border rounded text-center"
                          />
                        </td>
                        <td className="px-2 py-2 border text-right">${product.price.toLocaleString()}</td>
                        <td className="px-2 py-2 border text-right font-semibold">${product.total.toLocaleString()}</td>
                        <td className="px-2 py-2 border text-center">
                          <button
                            onClick={() => removeProduct(product.code)}
                            className="p-1 bg-red-500 text-white rounded hover:bg-red-600"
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

            {/* Totales */}
            <div className="border-t-4 border-gray-800 bg-gray-50 p-4">
              <div className="flex justify-between items-center mb-4">
                <span className="text-lg font-bold"></span>
                <span className="text-lg font-bold">Patio</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-4xl font-bold text-blue-600"></span>
                <span className="text-4xl font-bold text-gray-400">${totalPatio.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Panel lateral de ventas */}
        <div className={`absolute top-0 right-0 h-full bg-white border-l-2 border-gray-300 transition-all duration-300 ${isPanelOpen ? 'w-80' : 'w-0'} overflow-hidden`}>
          <div className="h-full flex flex-col">
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Ventas del arqueo</h2>
              <button
                onClick={() => setIsPanelOpen(false)}
                className="hover:bg-white hover:bg-opacity-20 rounded p-1"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {isLoadingVentas ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">Cargando ventas...</p>
                </div>
              ) : ventas.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-400 text-center">No hay ventas registradas</p>
                </div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="sticky top-0 bg-gray-100">
                    <tr>
                      <th className="p-2 font-semibold text-gray-700">Producto</th>
                      <th className="p-2 font-semibold text-gray-700 text-center">Cdad</th>
                      <th className="p-2 font-semibold text-gray-700 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ventas.map((venta, index) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="p-2 text-gray-800">
                          {venta.nombre_producto || 'Producto'}
                        </td>
                        <td className="p-2 text-gray-600 text-center">
                          {venta.cantidad}
                        </td>
                        <td className="p-2 font-semibold text-blue-600 text-right">
                          ${venta.total?.toLocaleString() || 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Total general */}
            {ventas.length > 0 && (
              <div className="border-t-2 border-gray-300 bg-gradient-to-r from-purple-50 to-blue-50 p-4">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-800">Total Ventas:</span>
                  <span className="text-2xl font-bold text-purple-600">
                    ${ventas.reduce((sum, v) => sum + (v.total || 0), 0).toLocaleString()}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Botón para abrir panel cuando está cerrado */}
        {!isPanelOpen && (
          <button
            onClick={() => setIsPanelOpen(true)}
            className="absolute top-4 right-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white p-2 rounded-lg shadow-lg hover:shadow-xl transition-shadow"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Botones de acción */}
      <div className="border-t-2 border-gray-300 p-4 flex gap-4 bg-gray-50">
        {puedeEditar && (
          <button
            onClick={handleSave}
            disabled={selectedProducts.length === 0 || isSaving || !numeroArqueo}
            className="flex items-center gap-2 px-8 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold text-lg disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {isSaving ? '⏳ Guardando...' : '💾 GUARDAR'}
          </button>
        )}
      </div>

      {/* Error Modal */}
      <ErrorModal
        isOpen={errorModal.isOpen}
        onClose={() => setErrorModal({ isOpen: false, message: '' })}
        title="Error"
        message={errorModal.message}
      />

      <style jsx>{`
        @keyframes slide-in {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default PatioSales;