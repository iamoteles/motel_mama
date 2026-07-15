import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Eye } from 'lucide-react';
import ProductosStockModal from './ProductosStockModal';
import DetalleGastoModal from './DetalleGastoModal';
import ConfirmDialog from '../../common/ConfirmDialog';
import ErrorModal from '../../common/ErrorModal';
import GastosProveedoresService from '../../../services/GastosProveedoresService';
import ProductoService from '../../../services/ProductoService';
import { usePermisos } from '../../../hooks/usePermisos';
import { useArqueo } from '../../../context/ArqueoContext';

const ProveedoresList = ({ onUpdate, disponible = 0 }) => {
  const [gastos, setGastos] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [gastoSeleccionado, setGastoSeleccionado] = useState(null);
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' });
  
  // ✅ Estado para confirmación de eliminación
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    gasto: null
  });

  const { arqueoActivo, loading: loadingArqueo } = useArqueo(); // 🆕

  // Permisos
  const permisos = usePermisos('gastos');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  const puedeAdicionar = permisos.includes('adicionar');
  const puedeBorrar = permisos.includes('borrar');
  

  const load = async () => {
    if (!arqueoActivo) return; // 🆕 validar arqueo antes de listar
    const res = await GastosProveedoresService.getGastos(arqueoActivo);
    if (res.success) setGastos(res.data);
  };

  useEffect(() => {
    if (puedeListar && !loadingArqueo && arqueoActivo) {
      load();
    }
  }, [puedeListar, loadingArqueo, arqueoActivo]);

  const handleSaveAll = async () => {
    await load();
    onUpdate();
  };

  // ✅ Abrir diálogo de confirmación
  const handleDelete = (gasto) => {
    setDeleteConfirm({
      isOpen: true,
      gasto: gasto
    });
  };

  // ✅ Confirmar eliminación y descontar stock
  const confirmDelete = async () => {
    const gasto = deleteConfirm.gasto;
    setDeleteConfirm({ isOpen: false, gasto: null });

    try {
      // 1️⃣ Obtener detalle de productos del gasto
      const detalleRes = await GastosProveedoresService.getDetalle(gasto.id);
      
      if (detalleRes.success && detalleRes.data.length > 0) {
        // 2️⃣ Reducir stock de cada producto
        for (const item of detalleRes.data) {
          const stockRes = await ProductoService.descontarStock(
            parseInt(item.product_code), 
            item.quantity
           
          );
          console.log("DESCUENTO", parseInt(item.product_code) + "- " + item.quantity)
          if (!stockRes.success) {
            console.warn(`No se pudo reducir stock del producto ${item.product_code}:`, stockRes.error);
          }
        }
      }

      // 3️⃣ Eliminar el gasto
      const deleteRes = await GastosProveedoresService.deleteGasto(gasto.id);
      
      if (deleteRes.success) {
        setGastos(gastos.filter(g => g.id !== gasto.id));
        onUpdate();
      } else {
        setErrorModal({
          isOpen: true,
          message: deleteRes.error || 'Error al eliminar el gasto'
        });
      }
    } catch (error) {
      setErrorModal({
        isOpen: true,
        message: 'Error al procesar la eliminación: ' + error.message
      });
    }
  };

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver los gastos proveedores.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-800">Gastos Proveedores</h2>
        {puedeAdicionar && (
          <button
            onClick={() => setShowModal(true)}
            disabled={!arqueoActivo}
            title={!arqueoActivo ? 'No hay un arqueo activo' : undefined}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" /> Agregar
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto border rounded-lg max-h-[50vh]">
        <table className="w-full">
          <thead className="bg-gray-100 sticky top-0">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Proveedor</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Factura</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Valor</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Crédito</th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {gastos.map(g => (
              <tr
                key={g.id}
                className="border-b hover:bg-gray-50 transition-colors"
              >
                <td className="px-4 py-3 text-sm">{g.nombre_proveedor}</td>
                <td className="px-4 py-3 text-sm">{g.factura}</td>
                <td className="px-4 py-3 text-sm text-right">${g.monto.toLocaleString()}</td>
                <td className="px-4 py-3 text-sm text-right">${g.credito.toLocaleString()}</td>
                <td className="px-4 py-3 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <button
                      onClick={() => setGastoSeleccionado(g)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                      title="Ver detalle"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                      {puedeBorrar && (
                      <button
                        onClick={() => handleDelete(g)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal para agregar nuevo gasto */}
      {showModal && (
        <ProductosStockModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSave={handleSaveAll}
          disponible={disponible}
        />
      )}

      {/* Modal de detalle */}
      {gastoSeleccionado && (
        <DetalleGastoModal
          gasto={gastoSeleccionado}
          onClose={() => setGastoSeleccionado(null)}
        />
      )}

      {/* ✅ Diálogo de confirmación de eliminación */}
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        type="danger"
        message={`¿Está seguro de eliminar el gasto del proveedor "${deleteConfirm.gasto?.nombre_proveedor}"? Esto descontará el stock de los productos asociados.`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, gasto: null })}
      />

      {/* ✅ Modal de error */}
      <ErrorModal
        isOpen={errorModal.isOpen}
        onClose={() => setErrorModal({ isOpen: false, message: '' })}
        title="Error"
        message={errorModal.message}
      />
    </div>
  );
};

export default ProveedoresList;