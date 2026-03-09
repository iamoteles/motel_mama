import React, { useEffect, useState } from 'react';
import Select from 'react-select';
import { X, Save } from 'lucide-react';
import EmpleadoService from '../../../services/EmpleadoService';

const EmpleadosGastoModal = ({ isOpen, onClose, onSave, disponible = 0 }) => {
  const [options, setOptions] = useState([]);
  const [form, setForm] = useState({
    id_empleado: '',
    descripcion: '',
    monto: '',
    arqueo: 1
  });
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      const res = await EmpleadoService.getEmpleadosActivos();
      if (res.success) setOptions(res.data.map(e => ({ value: e.id, label: e.nombre })));
    };
    load();
  }, []);

  const handleSave = () => {
    const monto = parseFloat(form.monto || 0);
    if (monto <= 0) {
      setError('El monto debe ser mayor a 0.');
      return;
    }
    if (monto > disponible) {
      setError(`No puedes gastar más del disponible: $${disponible.toLocaleString()}`);
      return;
    }
    setError('');
    onSave({ ...form, id_empleado: form.id_empleado.value, monto });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Agregar Gasto Empleado</h2>
          <button onClick={onClose}><X /></button>
        </div>

        <div className="mb-3 text-sm">
          <span className="text-gray-600">Disponible: </span>
          <span className="font-semibold text-green-700">${disponible.toLocaleString()}</span>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Empleado *</label>
            <Select
              options={options}
              onChange={opt => setForm({ ...form, id_empleado: opt })}
              placeholder="Buscar empleado..."
            />
          </div>
          <input className="w-full px-4 py-2 border rounded-lg" placeholder="Concepto" value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} />
          <input className="w-full px-4 py-2 border rounded-lg" placeholder="Valor $" type="number" step="0.01" value={form.monto} onChange={e => setForm({ ...form, monto: e.target.value })} />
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

export default EmpleadosGastoModal;