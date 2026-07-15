import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import OtrosGastosModal from './OtrosGastosModal';
import ConfirmDialog from '../../common/ConfirmDialog';
import GastosOtrosService from '../../../services/GastosOtrosService';
import { usePermisos } from '../../../hooks/usePermisos';
import { useArqueo } from '../../../context/ArqueoContext';
import ErrorModal from '../../common/ErrorModal';

const OtrosGastosList = ({ onUpdate, disponible }) => {
  const permisos = usePermisos('gastos');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  const puedeAdicionar = permisos.includes('adicionar');
  const puedeBorrar = permisos.includes('borrar');
  const { arqueoActivo, loading: loadingArqueo } = useArqueo(); // 🆕

  const [gastos, setGastos] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' }); // 🆕
  
  // ✅ Estado para confirmación de eliminación
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    gasto: null
  });

  const load = async () => {
    if (!arqueoActivo) return; // 🆕 validar arqueo antes de listar
    const res = await GastosOtrosService.getGastos(arqueoActivo);
    if (res.success) setGastos(res.data);
  };

  useEffect(() => {
    if (puedeListar && !loadingArqueo && arqueoActivo) {
      load();
    }
  }, [puedeListar, loadingArqueo, arqueoActivo]);

  const handleSave = async (data) => {
    if (!arqueoActivo) { // 🆕 validar arqueo antes de guardar
      setErrorModal({ isOpen: true, message: 'No hay un arqueo activo. No se puede guardar el gasto.' });
      return;
    }

    const payload = {
      ...data,
      arqueo: arqueoActivo
    };

    const res = await GastosOtrosService.createGasto(payload);
    if (res.success) {
      setGastos([...gastos, res.data]);
      setShowModal(false);
      onUpdate();
    } else {
      setErrorModal({ isOpen: true, message: res.error || 'Error al guardar el gasto' });
    }
  };

  // ✅ Abrir diálogo de confirmación
  const handleDelete = (gasto) => {
    setDeleteConfirm({
      isOpen: true,
      gasto: gasto
    });
  };

  // ✅ Confirmar eliminación
  const confirmDelete = async () => {
    const gasto = deleteConfirm.gasto;
    setDeleteConfirm({ isOpen: false, gasto: null });

    const res = await GastosOtrosService.deleteGasto(gasto.id);
    if (res.success) {
      setGastos(gastos.filter(g => g.id !== gasto.id));
      onUpdate();
    }
  };

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver los gastos otros.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-800">Otros Gastos</h2>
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
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Tipo</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Valor</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Crédito</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Descripción</th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {gastos.map(g => (
              <tr key={g.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 text-sm">{g.nombre_tipo_gasto}</td>
                <td className="px-4 py-3 text-sm text-right">${g.monto.toLocaleString()}</td>
                <td className="px-4 py-3 text-sm text-right">${g.credito.toLocaleString()}</td>
                <td className="px-4 py-3 text-sm">{g.descripcion}</td>
                <td className="px-4 py-3 text-center">
                  {puedeBorrar && (
                    <button onClick={() => handleDelete(g)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal para agregar */}
      {showModal && <OtrosGastosModal isOpen={showModal} onClose={() => setShowModal(false)} onSave={handleSave} disponible={disponible} />}

      {/* ✅ Diálogo de confirmación de eliminación */}
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        type="danger"
        message={`¿Está seguro de eliminar el gasto de tipo "${deleteConfirm.gasto?.nombre_tipo_gasto}"?`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, gasto: null })}
      />

      {/* 🆕 Modal de error */}
      <ErrorModal
        isOpen={errorModal.isOpen}
        onClose={() => setErrorModal({ isOpen: false, message: '' })}
        title="Error"
        message={errorModal.message}
      />
    </div>
  );
};

export default OtrosGastosList;