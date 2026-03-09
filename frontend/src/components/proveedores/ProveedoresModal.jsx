import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';

const ProveedoresModal = ({ isOpen, onClose, onSave, proveedor }) => {
  const [formData, setFormData] = useState({
    nit: '',
    nombre: '',
    direccion: '',
    telefono: '',
    activo: 1
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (proveedor) {
      setFormData(proveedor);
    } else {
      setFormData({
        nit: '',
        nombre: '',
        direccion: '',
        telefono: '',
        activo: 1
      });
    }
  }, [proveedor]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors = {};
    
    if (!formData.nit.trim()) {
      newErrors.nit = 'El NIT es requerido';
    }
    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es requerido';
    }
    if (!formData.direccion.trim()) {
      newErrors.direccion = 'La dirección es requerida';
    }
    if (!formData.telefono.trim()) {
      newErrors.telefono = 'El teléfono es requerido';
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
    // Limpiar error del campo cuando el usuario escribe
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: ''
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">
            {proveedor ? 'Editar Proveedor' : 'Nuevo Proveedor'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              NIT <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nit"
              value={formData.nit}
              onChange={handleChange}
              className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none transition ${
                errors.nit ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'
              }`}
              placeholder="Ingrese el NIT"
            />
            {errors.nit && (
              <p className="mt-1 text-sm text-red-500">{errors.nit}</p>
            )}
          </div>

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
                errors.nombre ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'
              }`}
              placeholder="Ingrese el nombre"
            />
            {errors.nombre && (
              <p className="mt-1 text-sm text-red-500">{errors.nombre}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Dirección <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="direccion"
              value={formData.direccion}
              onChange={handleChange}
              className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none transition ${
                errors.direccion ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'
              }`}
              placeholder="Ingrese la dirección"
            />
            {errors.direccion && (
              <p className="mt-1 text-sm text-red-500">{errors.direccion}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Teléfono <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="telefono"
              value={formData.telefono}
              onChange={handleChange}
              className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none transition ${
                errors.telefono ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'
              }`}
              placeholder="Ingrese el teléfono"
            />
            {errors.telefono && (
              <p className="mt-1 text-sm text-red-500">{errors.telefono}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Estado
            </label>
            <select
              name="activo"
              value={formData.activo}
              onChange={handleChange}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition"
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
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
          >
            <Save className="w-5 h-5" />
            {proveedor ? 'Actualizar' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProveedoresModal;