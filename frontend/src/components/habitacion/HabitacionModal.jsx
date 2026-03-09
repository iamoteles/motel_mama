import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import TipoHabitacionService from '../../services/TipoHabitacionService';

const HabitacionModal = ({ isOpen, onClose, onSave, habitacion }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    id_tipo_habitacion: '',
    activo: 1
  });
  
  const [tiposHabitacion, setTiposHabitacion] = useState([]);
  const [errors, setErrors] = useState({});
  const [isLoadingTipos, setIsLoadingTipos] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadTiposHabitacion();
    }
  }, [isOpen]);

  useEffect(() => {
    if (habitacion) {
      setFormData({
        nombre: habitacion.nombre || '',
        id_tipo_habitacion: habitacion.id_tipo_habitacion || '',
        activo: habitacion.activo || 1
      });
    } else {
      setFormData({ nombre: '', id_tipo_habitacion: '', activo: 1 });
    }
  }, [habitacion]);

  const loadTiposHabitacion = async () => {
    setIsLoadingTipos(true);
    const result = await TipoHabitacionService.getTiposHabitacion(0, 100);
    
    if (result.success) {
      // Filtrar solo los tipos activos
      const tiposActivos = result.data.filter(tipo => tipo.activo === 1);
      setTiposHabitacion(tiposActivos);
    } else {
      console.error('Error al cargar tipos de habitación:', result.error);
      setTiposHabitacion([]);
    }
    setIsLoadingTipos(false);
  };

  if (!isOpen) return null;

  const validate = () => {
    const newErrors = {};
    
    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es requerido';
    }

    if (!formData.id_tipo_habitacion) {
      newErrors.id_tipo_habitacion = 'Debe seleccionar un tipo de habitación';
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
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">
            {habitacion ? 'Editar Habitación' : 'Nueva Habitación'}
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
                errors.nombre ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'
              }`}
              placeholder="Ej: 101, 201, Suite A"
            />
            {errors.nombre && <p className="mt-1 text-sm text-red-500">{errors.nombre}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Tipo de Habitación <span className="text-red-500">*</span>
            </label>
            <select
              name="id_tipo_habitacion"
              value={formData.id_tipo_habitacion}
              onChange={handleChange}
              disabled={isLoadingTipos}
              className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none transition ${
                errors.id_tipo_habitacion ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'
              } ${isLoadingTipos ? 'bg-gray-100' : ''}`}
            >
              <option value="">
                {isLoadingTipos ? 'Cargando...' : 'Seleccione un tipo'}
              </option>
              {tiposHabitacion.map((tipo) => (
                <option key={tipo.id || tipo.tipo_id} value={tipo.id || tipo.tipo_id}>
                  {tipo.nombre}
                </option>
              ))}
            </select>
            {errors.id_tipo_habitacion && (
              <p className="mt-1 text-sm text-red-500">{errors.id_tipo_habitacion}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Estado</label>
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
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
};

export default HabitacionModal;