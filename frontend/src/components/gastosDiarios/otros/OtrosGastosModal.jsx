import React, { useEffect, useState } from 'react';
import Select from 'react-select';
import { X, Save } from 'lucide-react';
import TipoGastoService from '../../../services/TipoGastoService';

const OtrosGastosModal = ({ isOpen, onClose, onSave, disponible = 0 }) => {
  const [options, setOptions] = useState([]);
  const [form, setForm] = useState({
    id_tipo_gasto: '',
    descripcion: '',
    monto: '',
    credito: '',
    arqueo: 1
  });
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      const res = await TipoGastoService.getTiposGastoActivos();
      if (res.success)
        setOptions(res.data.map(t => ({ value: t.id, label: t.nombre })));
    };
    load();
  }, []);

  const handleSave = () => {
    const monto = parseFloat(form.monto || 0);
    
    // ✅ Permite cero, pero valida que no sea negativo
    if (monto < 0) {
      setError('El monto no puede ser negativo.');
      return;
    }
    
    // ✅ Solo valida disponible si el monto es mayor a cero
    if (monto > disponible) {
      setError(`No puedes gastar más del disponible: $${disponible.toLocaleString()}`);
      return;
    }
    
    setError('');
    onSave({
      ...form,
      id_tipo_gasto: form.id_tipo_gasto.value,
      monto,
      credito: parseFloat(form.credito || 0)
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Agregar Otro Gasto</h2>
          <button onClick={onClose}><X /></button>
        </div>

        <div className="mb-3 text-sm">
          <span className="text-gray-600">Disponible: </span>
          <span className="font-semibold text-green-700">${disponible.toLocaleString()}</span>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Tipo de Gasto *</label>
            <Select
              options={options}
              onChange={opt => setForm({ ...form, id_tipo_gasto: opt })}
              placeholder="Buscar tipo..."
            />
          </div>
          <input className="w-full px-4 py-2 border rounded-lg" placeholder="Descripción" value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} />
          <input className="w-full px-4 py-2 border rounded-lg" placeholder="Valor $" type="number" step="0.01" min="0" value={form.monto} onChange={e => setForm({ ...form, monto: e.target.value })} />
          <input className="w-full px-4 py-2 border rounded-lg" placeholder="Crédito $" type="number" step="0.01" min="0" value={form.credito} onChange={e => setForm({ ...form, credito: e.target.value })} />
          {error && <p className="text-red-600 text-sm">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button onClick={onClose} className="px-4 py-2 bg-gray-300 rounded-lg">Cancelar</button>
          <button onClick={handleSave} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg"><Save className="w-4 h-4" /> Guardar</button>
        </div>
      </div>
    </div>
  );
};

export default OtrosGastosModal;