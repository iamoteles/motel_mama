import React, { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2 } from 'lucide-react';
import TipoHabitacionService from '../../services/TipoHabitacionService';

const TipoHabitacionReservaModal = ({ isOpen, onClose, onSave, tipoHabitacionReserva }) => {
  const [formData, setFormData] = useState({
    tipo_habitacion_id: '',   // ← ID del tipo_habitacion existente
    activo: 1
  });
  const [precios, setPrecios]           = useState({});
  const [nuevoPrecio, setNuevoPrecio]   = useState({ clave: '', valor: '' });
  const [errors, setErrors]             = useState({});
  const [tiposMotel, setTiposMotel]     = useState([]);
  const [loadingTipos, setLoadingTipos] = useState(false);

  useEffect(() => {
    if (isOpen) cargarTiposMotel();
  }, [isOpen]);

  useEffect(() => {
    if (tipoHabitacionReserva) {
      setFormData({
        tipo_habitacion_id: tipoHabitacionReserva.tipo_habitacion_id
          || tipoHabitacionReserva.tipo_habitacion?.id
          || '',
        activo: tipoHabitacionReserva.activo ?? 1
      });
      let preciosObj = {};
      if (typeof tipoHabitacionReserva.precios === 'string') {
        try { preciosObj = JSON.parse(tipoHabitacionReserva.precios); } catch { preciosObj = {}; }
      } else {
        preciosObj = tipoHabitacionReserva.precios || {};
      }
      setPrecios(preciosObj);
    } else {
      setFormData({ tipo_habitacion_id: '', activo: 1 });
      setPrecios({});
    }
    setErrors({});
    setNuevoPrecio({ clave: '', valor: '' });
  }, [tipoHabitacionReserva, isOpen]);

  const cargarTiposMotel = async () => {
    setLoadingTipos(true);
    const result = await TipoHabitacionService.getTiposHabitacion();
    if (result.success) setTiposMotel(result.data);
    setLoadingTipos(false);
  };

  if (!isOpen) return null;

  const validate = () => {
    const newErrors = {};
    if (!formData.tipo_habitacion_id) newErrors.tipo_habitacion_id = 'Seleccione un tipo de habitación';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) onSave({ ...formData, precios });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  const agregarPrecio = () => {
    const clave = String(parseInt(nuevoPrecio.clave));
    const valor = parseFloat(nuevoPrecio.valor);
    if (!nuevoPrecio.clave || isNaN(valor) || valor < 0) return;
    setPrecios({ ...precios, [clave]: valor });
    setNuevoPrecio({ clave: '', valor: '' });
  };

  const eliminarPrecio = (clave) => {
    const nuevosPrecios = { ...precios };
    delete nuevosPrecios[clave];
    setPrecios(nuevosPrecios);
  };

  const formatMinutos = (min) => {
    const m = parseInt(min);
    if (isNaN(m)) return min;
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60), r = m % 60;
    return r > 0 ? `${h}h ${r}min` : `${h}h`;
  };

  const preciosOrdenados = Object.entries(precios).sort(([a], [b]) => {
    const na = parseInt(a), nb = parseInt(b);
    return isNaN(na) || isNaN(nb) ? a.localeCompare(b) : na - nb;
  });

  // Nombre del tipo seleccionado para mostrar info
  const tipoSeleccionado = tiposMotel.find(t => t.id === parseInt(formData.tipo_habitacion_id));

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden">

        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">
            {tipoHabitacionReserva ? 'Editar Tipo de Habitación (Reservas)' : 'Nuevo Tipo de Habitación (Reservas)'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">

          {/* Select tipo_habitacion → guarda tipo_habitacion_id */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Tipo de habitación <span className="text-red-500">*</span>
            </label>
            <select
              name="tipo_habitacion_id"
              value={formData.tipo_habitacion_id}
              onChange={handleChange}
              disabled={loadingTipos}
              className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none transition ${
                errors.tipo_habitacion_id ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'
              }`}
            >
              <option value="">— Seleccionar tipo —</option>
              {tiposMotel.map(t => (
                <option key={t.id} value={t.id}>{t.nombre}</option>
              ))}
            </select>
            {errors.tipo_habitacion_id && (
              <p className="mt-1 text-sm text-red-500">{errors.tipo_habitacion_id}</p>
            )}
            {tipoSeleccionado?.descripcion && (
              <p className="mt-1 text-xs text-gray-500">{tipoSeleccionado.descripcion}</p>
            )}
          </div>

          {/* Estado */}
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

          {/* Precios */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Precios por minutos
            </label>

            <div className="bg-gray-50 p-4 rounded-lg mb-3">
              <p className="text-sm text-gray-600 mb-2">Agregar nuevo precio:</p>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={nuevoPrecio.clave}
                  onChange={(e) => setNuevoPrecio({ ...nuevoPrecio, clave: e.target.value })}
                  placeholder="Minutos (ej: 60, 120)"
                  min="1"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="number"
                  value={nuevoPrecio.valor}
                  onChange={(e) => setNuevoPrecio({ ...nuevoPrecio, valor: e.target.value })}
                  placeholder="Precio"
                  min="0"
                  className="w-36 px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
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
              {preciosOrdenados.length === 0 ? (
                <div className="p-4 text-center text-gray-400 text-sm">
                  No hay precios configurados
                </div>
              ) : (
                <table className="w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Minutos</th>
                      <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Tiempo</th>
                      <th className="px-4 py-2 text-right text-sm font-semibold text-gray-700">Precio</th>
                      <th className="px-4 py-2 text-center text-sm font-semibold text-gray-700">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preciosOrdenados.map(([clave, valor]) => (
                      <tr key={clave} className="border-t">
                        <td className="px-4 py-2">
                          <input
                            type="number"
                            value={clave}
                            min="1"
                            onChange={(e) => {
                              const nuevaClave = String(parseInt(e.target.value));
                              const nuevosPrecios = { ...precios };
                              delete nuevosPrecios[clave];
                              nuevosPrecios[nuevaClave] = valor;
                              setPrecios(nuevosPrecios);
                            }}
                            className="w-24 px-2 py-1 border border-gray-300 rounded focus:border-blue-500 focus:outline-none"
                          />
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-500">
                          {formatMinutos(clave)}
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-gray-500">$</span>
                            <input
                              type="number"
                              value={valor}
                              min="0"
                              onChange={(e) => setPrecios({
                                ...precios,
                                [clave]: parseFloat(e.target.value) || 0
                              })}
                              className="w-32 px-2 py-1 border border-gray-300 rounded text-right focus:border-blue-500 focus:outline-none"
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
            <p className="text-xs text-gray-500 mt-2">Ej: 60 min → $20.000 · 120 min → $35.000</p>
          </div>

        </div>

        <div className="bg-gray-100 p-4 flex gap-4 justify-end">
          <button onClick={onClose} className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-semibold">
            Cancelar
          </button>
          <button onClick={handleSubmit} className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold">
            <Save className="w-5 h-5" /> Guardar
          </button>
        </div>

      </div>
    </div>
  );
};

export default TipoHabitacionReservaModal;