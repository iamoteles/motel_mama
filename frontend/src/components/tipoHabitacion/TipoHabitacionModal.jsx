import React, { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2 } from 'lucide-react';

const TipoHabitacionModal = ({ isOpen, onClose, onSave, tipoHabitacion }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    activo: 1
  });
  
  const [precios, setPrecios] = useState({});
  const [nuevoPrecio, setNuevoPrecio] = useState({ clave: '', valor: '' });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (tipoHabitacion) {
      setFormData({
        nombre: tipoHabitacion.nombre || '',
        activo: tipoHabitacion.activo || 1
      });
      
      // Parsear precios si es string
      let preciosObj = {};
      if (typeof tipoHabitacion.precios === 'string') {
        try {
          preciosObj = JSON.parse(tipoHabitacion.precios);
        } catch (e) {
          preciosObj = {};
        }
      } else {
        preciosObj = tipoHabitacion.precios || {};
      }
      setPrecios(preciosObj);
    } else {
      setFormData({ nombre: '', activo: 1 });
      setPrecios({});
    }
  }, [tipoHabitacion]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors = {};
    
    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es requerido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) {
      const dataToSave = {
        ...formData,
        precios: precios
      };
      onSave(dataToSave);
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

  const agregarPrecio = () => {
    if (nuevoPrecio.clave && nuevoPrecio.valor) {
      setPrecios({
        ...precios,
        [nuevoPrecio.clave]: parseFloat(nuevoPrecio.valor)
      });
      setNuevoPrecio({ clave: '', valor: '' });
    }
  };

  const eliminarPrecio = (clave) => {
  const nuevosPrecios = { ...precios }; // Corregido (estaba "nuevosPre cios")
  delete nuevosPrecios[clave];
  setPrecios(nuevosPrecios);
};

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">
            {tipoHabitacion ? 'Editar Tipo de Habitación' : 'Nuevo Tipo de Habitación'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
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
              placeholder="Ej: Sencilla, Doble, Suite"
            />
            {errors.nombre && <p className="mt-1 text-sm text-red-500">{errors.nombre}</p>}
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

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Precios
            </label>
            
            <div className="bg-gray-50 p-4 rounded-lg mb-3">
              <p className="text-sm text-gray-600 mb-2">Agregar nuevo precio:</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={nuevoPrecio.clave}
                  onChange={(e) => setNuevoPrecio({ ...nuevoPrecio, clave: e.target.value })}
                  placeholder="Nombre (ej: 60, 120)"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="number"
                  value={nuevoPrecio.valor}
                  onChange={(e) => setNuevoPrecio({ ...nuevoPrecio, valor: e.target.value })}
                  placeholder="Precio"
                  className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                />
                <button
                  onClick={agregarPrecio}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="border-2 border-gray-200 rounded-lg overflow-hidden">
              {Object.keys(precios).length === 0 ? (
                <div className="p-4 text-center text-gray-400 text-sm">
                  No hay precios configurados
                </div>
              ) : (
                <table className="w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-2 text-left text-sm font-semibold">Concepto</th>
                      <th className="px-4 py-2 text-right text-sm font-semibold">Precio</th>
                      <th className="px-4 py-2 text-center text-sm font-semibold">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(precios).map(([clave, valor]) => (
                      <tr key={clave} className="border-t">
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={clave}
                            onChange={(e) => {
                              const nuevaClave = e.target.value;
                              const nuevosPrecios = { ...precios };
                              delete nuevosPrecios[clave];
                              nuevosPrecios[nuevaClave] = valor;
                              setPrecios(nuevosPrecios);
                            }}
                            className="w-full px-2 py-1 border border-gray-300 rounded focus:border-blue-500 focus:outline-none"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-gray-600">$</span>
                            <input
                              type="number"
                              value={valor}
                              onChange={(e) => {
                                setPrecios({
                                  ...precios,
                                  [clave]: parseFloat(e.target.value) || 0
                                });
                              }}
                              className="w-28 px-2 py-1 border border-gray-300 rounded text-right focus:border-blue-500 focus:outline-none"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-2 text-center">
                          <button
                            onClick={() => eliminarPrecio(clave)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <p className="text-xs text-gray-500 mt-2">
              Ejemplo: "60": 20000, "120": 30000 (minutos: precio)
            </p>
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

export default TipoHabitacionModal;