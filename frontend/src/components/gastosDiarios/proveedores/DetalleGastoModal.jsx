import React, { useEffect, useState } from 'react';
import { X, Package } from 'lucide-react';
import GastosProveedoresService from '../../../services/GastosProveedoresService';

const DetalleGastoModal = ({ gasto, onClose }) => {
  const [detalle, setDetalle] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetalle = async () => {
      const res = await GastosProveedoresService.getDetalle(gasto.id);
      if (res.success) setDetalle(res.data);
      setLoading(false);
    };
    fetchDetalle();
  }, [gasto.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">{gasto.nombre_proveedor}</h2>
            <p className="text-sm text-gray-500">Factura: <span className="font-medium text-gray-700">{gasto.factura}</span></p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Resumen */}
        <div className="flex gap-4 px-6 py-3 bg-blue-50 border-b text-sm">
          <span className="text-gray-600">
            Valor: <span className="font-semibold text-gray-800">${gasto.monto.toLocaleString()}</span>
          </span>
          <span className="text-gray-400">|</span>
          <span className="text-gray-600">
            Crédito: <span className="font-semibold text-gray-800">${gasto.credito.toLocaleString()}</span>
          </span>
        </div>

        {/* Detalle productos */}
        <div className="px-6 py-4 max-h-80 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center items-center py-10 text-gray-400">
              <span className="text-sm">Cargando detalle...</span>
            </div>
          ) : detalle.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-gray-400 gap-2">
              <Package className="w-8 h-8" />
              <span className="text-sm">Sin productos registrados</span>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-2 font-medium">Código</th>
                  <th className="pb-2 font-medium">Descripción</th>
                  <th className="pb-2 font-medium text-right">Cant.</th>
                </tr>
              </thead>
              <tbody>
                {detalle.map((d) => (
                  <tr key={d.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="py-2 pr-4 text-gray-600 font-mono">{d.product_code}</td>
                    <td className="py-2 pr-4 text-gray-800">{d.product_description || '—'}</td>
                    <td className="py-2 text-right font-semibold text-gray-800">{d.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default DetalleGastoModal;