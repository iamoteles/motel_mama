// src/components/tipoGasto/TipoGastoModal.jsx
import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';

const TipoGastoModal = ({ isOpen, onClose, onSave, tipoGasto }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    activo: 1
  });
  
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (tipoGasto) {
      setFormData({
        nombre: tipoGasto.nombre || '',
        activo: tipoGasto.activo !== undefined ? tipoGasto.activo : 1
      });
    } else {
      setFormData({ nombre: '', activo: 1 });
    }
    setErrors({});
  }, [tipoGasto, isOpen]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors = {};
    
    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es requerido';
    } else if (formData.nombre.trim().length < 2) {
      newErrors.nombre = 'El nombre debe tener al menos 2 caracteres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) {
      onSave(formData);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">
            {tipoGasto ? 'Editar Tipo de Gasto' : 'Nuevo Tipo de Gasto'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Nombre <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
              className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none transition ${
                errors.nombre ? 'border-red-500' : 'border-gray-300 focus:border-green-500'
              }`}
              placeholder="Ej: Mantenimiento, Servicios Públicos"
              maxLength={50}
            />
            {errors.nombre && <p className="mt-1 text-sm text-red-500">{errors.nombre}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Estado</label>
            <select
              name="activo"
              value={formData.activo}
              onChange={handleChange}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none transition"
            >
              <option value={1}>Activo</option>
              <option value={0}>Inactivo</option>
            </select>
          </div>
        </div>

        <div className="bg-gray-100 p-4 flex gap-4 justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-semibold"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold"
          >
            <Save className="w-5 h-5" />
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
};

export default TipoGastoModal;