import React, { useEffect, useState } from 'react';
import { DollarSign, Receipt, User, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import ProveedoresList from './proveedores/ProveedoresList';
import EmpleadosGastoList from './empleados/EmpleadosGastoList';
import OtrosGastosList from './otros/OtrosGastosList';
import GastosProveedoresService from '../../services/GastosProveedoresService';
import GastosEmpleadosService from '../../services/GastosEmpleadosService';
import GastosOtrosService from '../../services/GastosOtrosService';
import ArqueoService from '../../services/ArqueoService';
import { useArqueo } from '../../context/ArqueoContext';

const GastosDiarios = () => {
  const { arqueoActivo: arqueoId, loading: loadingArqueo, refrescarArqueo } = useArqueo(); // 🆕
  const [activeTab, setActiveTab] = useState('proveedores');
  const [showResumen, setShowResumen] = useState(true);
  const [resumen, setResumen] = useState({
    caja: 0,
    proveedores: 0,
    empleados: 0,
    otros: 0,
    credito: 0,
    total: 0
  });

  const tabs = [
    { key: 'proveedores', label: 'Proveedores', icon: <Receipt className="w-4 h-4" /> },
    { key: 'empleados', label: 'Empleados', icon: <User className="w-4 h-4" /> },
    { key: 'otros', label: 'Otros Gastos', icon: <FileText className="w-4 h-4" /> },
  ];

  const [disponible, setDisponible] = useState(0);

  const calcular = async () => {
    if (!arqueoId) return; // 🆕 validar arqueo antes de listar/calcular
    const [cajaRes, prov, emp, otr] = await Promise.all([
      ArqueoService.getTotalCaja(arqueoId),
      GastosProveedoresService.getGastos(arqueoId),
      GastosEmpleadosService.getGastos(arqueoId),
      GastosOtrosService.getGastos(arqueoId)
    ]);

    const caja   = cajaRes.success ? cajaRes.data : 0;
    const p = prov.success ? prov.data.reduce((s,x)=>s+x.monto,0) : 0;
    const e = emp.success ? emp.data.reduce((s,x)=>s+x.monto,0) : 0;
    const o = otr.success ? otr.data.reduce((s,x)=>s+x.monto,0) : 0;
    const c = (prov.success ? prov.data.reduce((s,x)=>s+x.credito,0) : 0) +
              (otr.success ? otr.data.reduce((s,x)=>s+x.credito,0) : 0);

    const gastado = p + e + o;
    setResumen({ caja, proveedores:p, empleados:e, otros:o, credito:c, total:caja-gastado });
    setDisponible(caja - gastado);   // <-- saldo libre
  };

  // 🆕 Al entrar a la vista, refrescar el arqueo activo contra el backend
  // (por si se cerró mientras el usuario no estaba en esta pantalla) y luego calcular.
  useEffect(() => {
    refrescarArqueo();
  }, []);

  useEffect(() => {
    if (!loadingArqueo) calcular();
  }, [loadingArqueo, arqueoId]);

  return (
    <div className="h-full flex flex-col bg-gray-50 p-6">
      <div className="mb-4">
        <h1 className="text-3xl font-bold text-gray-800">Gastos Diarios</h1>
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden relative">
        <div className="flex-1 flex flex-col bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="flex border-b bg-gray-50">
            {tabs.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`flex-1 px-6 py-3 font-semibold transition flex items-center justify-center gap-2 ${activeTab === tab.key ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-gray-800'}`}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-auto p-6">
            {activeTab === 'proveedores' && <ProveedoresList onUpdate={calcular} disponible={disponible} />}
            {activeTab === 'empleados' && <EmpleadosGastoList onUpdate={calcular} disponible={disponible} />}
            {activeTab === 'otros' && (<OtrosGastosList onUpdate={calcular} disponible={disponible} />)}
          </div>
        </div>

        {showResumen && (
          <div className="w-80 flex flex-col gap-4">
            <div className="bg-white rounded-lg shadow-sm">
              <div className="flex items-center justify-between px-6 pt-4">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><DollarSign className="w-5 h-5" /> Resumen</h2>
                <button onClick={() => setShowResumen(false)} className="p-1 rounded-full hover:bg-gray-200"><ChevronLeft className="w-5 h-5 text-gray-600" /></button>
              </div>
              <div className="p-6 pt-2 space-y-3">
                <div className="flex justify-between py-2 border-b"><span className="text-sm font-medium text-gray-600">Caja $</span><span className="text-lg font-bold text-green-600">${resumen.caja.toLocaleString()}</span></div>
                <div className="flex justify-between py-2 border-b"><span className="text-sm font-medium text-gray-600">Proveedores $</span><span className="text-lg font-bold text-red-600">${resumen.proveedores.toLocaleString()}</span></div>
                <div className="flex justify-between py-2 border-b"><span className="text-sm font-medium text-gray-600">Empleados $</span><span className="text-lg font-bold text-orange-600">${resumen.empleados.toLocaleString()}</span></div>
                <div className="flex justify-between py-2 border-b"><span className="text-sm font-medium text-gray-600">Otros Gastos $</span><span className="text-lg font-bold text-purple-600">${resumen.otros.toLocaleString()}</span></div>
                <div className="flex justify-between py-2 border-b"><span className="text-sm font-medium text-gray-600">Crédito $</span><span className="text-lg font-bold text-blue-600">${resumen.credito.toLocaleString()}</span></div>
                <div className="flex justify-between items-center py-3 bg-gray-900 text-white rounded-lg px-4 mt-4"><span className="text-sm font-bold">TOTAL $</span><span className="text-2xl font-bold">${resumen.total.toLocaleString()}</span></div>
              </div>
            </div>
          </div>
        )}

        {!showResumen && (
          <button onClick={() => setShowResumen(true)} className="fixed right-4 top-1/2 -translate-y-1/2 bg-gray-700 text-white px-3 py-2 rounded-lg shadow hover:bg-gray-800 z-40"><ChevronRight className="w-5 h-5" /></button>
        )}
      </div>
    </div>
  );
};

export default GastosDiarios;