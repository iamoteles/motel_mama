import React, { useState, useEffect } from 'react';
import { X, Save, Clock, DollarSign } from 'lucide-react';
import TipoHabitacionReservaService from '../../services/TipoHabitacionReservaService';

const CANALES = ['interno', 'web', 'llamada', 'whatsapp'];
const METODOS_PAGO = ['efectivo', 'datafono', 'transferencia'];

const ReservaModal = ({ isOpen, onClose, onSave, reserva }) => {
  const [formData, setFormData] = useState({
    tipo_habitacion_reserva_id: '',
    minutos:        '',
    precio:         '',
    nombre_cliente: '',
    telefono:       '',
    documento:      '',
    fecha_entrada:  '',
    canal:          'interno',
    estado:         'reservada',
    metodo_pago:    'efectivo',
    referencia_pago: '',
    valor_pagado:   '',
    notas:          ''
  });

  // Datos cargados desde el backend
  const [todosLosTipos, setTodosLosTipos]       = useState([]);   // todos los registros activos
  // Agrupado por nombre de tipo_habitacion: { "Sin parqueadero": [...], "Con parqueadero": [...] }
  const [tiposAgrupados, setTiposAgrupados]       = useState({});
  const [nombreSeleccionado, setNombreSeleccionado] = useState(''); // paso 1
  const [tipoSeleccionado, setTipoSeleccionado]   = useState(null); // registro tipo_habitacion_reserva
  const [opcionesMinutos, setOpcionesMinutos]     = useState([]);
  const [errors, setErrors]                       = useState({});
  const [loadingTipos, setLoadingTipos]           = useState(false);

  useEffect(() => { if (isOpen) cargarTipos(); }, [isOpen]);

  useEffect(() => {
    if (reserva) {
      const tipoId = reserva.tipo_habitacion_reserva_id
        || reserva.tipo_habitacion_reserva?.id
        || '';
      setFormData({
        tipo_habitacion_reserva_id: tipoId,
        minutos:        reserva.minutos        || '',
        precio:         reserva.precio         || '',
        nombre_cliente: reserva.nombre_cliente || '',
        telefono:       reserva.telefono       || '',
        documento:      reserva.documento      || '',
        fecha_entrada:  reserva.fecha_entrada ? reserva.fecha_entrada.slice(0, 16) : '',
        canal:          reserva.canal  || 'interno',
        estado:         reserva.estado || 'reservada',
        metodo_pago:    reserva.metodo_pago || 'efectivo',
        referencia_pago: reserva.referencia_pago || '',
        valor_pagado:   reserva.valor_pagado || reserva.precio || '',
        notas:          reserva.notas  || ''
      });
      // Restaurar nombre seleccionado al editar
      if (reserva.tipo_habitacion_reserva?.tipo_habitacion?.nombre) {
        setNombreSeleccionado(reserva.tipo_habitacion_reserva.tipo_habitacion.nombre);
      }
    } else {
      const now = new Date(); now.setMinutes(0, 0, 0);
      setFormData({
        tipo_habitacion_reserva_id: '',
        minutos: '', precio: '', nombre_cliente: '',
        telefono: '', documento: '',
        fecha_entrada: now.toISOString().slice(0, 16),
        canal: 'interno', estado: 'reservada',
        metodo_pago: 'efectivo', referencia_pago: '', valor_pagado: '',
        notas: ''
      });
      setNombreSeleccionado('');
      setTipoSeleccionado(null);
      setOpcionesMinutos([]);
    }
    setErrors({});
  }, [reserva, isOpen]);

  // Cuando cambia el nombre → filtrar registros con ese tipo_habitacion
  useEffect(() => {
    if (!nombreSeleccionado) {
      setTipoSeleccionado(null);
      setOpcionesMinutos([]);
      setFormData(prev => ({ ...prev, tipo_habitacion_reserva_id: '', minutos: '', precio: '' }));
      return;
    }
    const lista = tiposAgrupados[nombreSeleccionado] || [];
    // Puede haber solo 1 registro por nombre o varios (uno por variante de precios)
    if (lista.length === 1) {
      aplicarTipo(lista[0]);
    } else {
      // Si hay varios, usar el primero por defecto y dejar que el usuario elija minutos
      aplicarTipo(lista[0]);
    }
  }, [nombreSeleccionado, tiposAgrupados]);

  // Cuando cambia minutos → autocomplete precio
  useEffect(() => {
    if (!formData.minutos || !tipoSeleccionado) return;
    const precio = TipoHabitacionReservaService.getPrecioPorMinutos(
      tipoSeleccionado.precios, formData.minutos
    );
    if (precio !== null) setFormData(prev => ({ ...prev, precio: String(precio), valor_pagado: prev.valor_pagado || String(precio) }));
  }, [formData.minutos, tipoSeleccionado]);

  const cargarTipos = async () => {
    setLoadingTipos(true);
    const result = await TipoHabitacionReservaService.getTiposActivos();
    if (result.success) {
      setTodosLosTipos(result.data);

      // Agrupar por tipo_habitacion.nombre (viene de la relación embebida)
      const agrupado = {};
      result.data.forEach(t => {
        const nombre = t.tipo_habitacion?.nombre || `ID ${t.tipo_habitacion_id}`;
        if (!agrupado[nombre]) agrupado[nombre] = [];
        agrupado[nombre].push(t);
      });
      setTiposAgrupados(agrupado);

      // Al editar, reconstruir tipo y opciones
      if (reserva?.tipo_habitacion_reserva_id) {
        const tipo = result.data.find(t => t.id === reserva.tipo_habitacion_reserva_id);
        if (tipo) aplicarTipo(tipo, false); // false = no limpiar minutos/precio
      }
    }
    setLoadingTipos(false);
  };

  const aplicarTipo = (tipo, limpiarSeleccion = true) => {
    setTipoSeleccionado(tipo);
    const opts = TipoHabitacionReservaService.getOpcionesOrdenadas(tipo.precios);
    setOpcionesMinutos(opts);
    setFormData(prev => ({
      ...prev,
      tipo_habitacion_reserva_id: tipo.id,
      ...(limpiarSeleccion && !reserva ? { minutos: '', precio: '' } : {})
    }));
  };

  if (!isOpen) return null;

  const validate = () => {
    const newErrors = {};
    if (!formData.tipo_habitacion_reserva_id) newErrors.tipo_habitacion_reserva_id = 'Seleccione un tipo de habitación';
    if (!formData.minutos)       newErrors.minutos = 'Seleccione el tiempo';
    if (!formData.fecha_entrada) newErrors.fecha_entrada = 'La fecha de entrada es requerida';
    if (!formData.telefono.trim()) newErrors.telefono = 'El telefono es obligatorio';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) {
      onSave({
        ...formData,
        valor_pagado: formData.valor_pagado || formData.precio || '0',
        fecha_entrada: formData.fecha_entrada
          ? new Date(formData.fecha_entrada).toISOString()
          : null
      });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
      ...(name === 'precio' && !prev.valor_pagado ? { valor_pagado: value } : {})
    }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const formatMinutos = (min) => {
    const m = parseInt(min);
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60), r = m % 60;
    return r > 0 ? `${h}h ${r}min` : `${h}h`;
  };

  const nombresDisponibles = Object.keys(tiposAgrupados).sort();

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">

        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{reserva ? 'Editar Reserva' : 'Nueva Reserva'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">

          {/* ── PASO 1: Nombre del tipo de habitación ── */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Tipo de habitación <span className="text-red-500">*</span>
            </label>
            <select
              value={nombreSeleccionado}
              onChange={(e) => setNombreSeleccionado(e.target.value)}
              disabled={loadingTipos}
              className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none transition ${
                errors.tipo_habitacion_reserva_id ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'
              }`}
            >
              <option value="">— Seleccionar tipo —</option>
              {nombresDisponibles.map(nombre => (
                <option key={nombre} value={nombre}>{nombre}</option>
              ))}
            </select>
            {errors.tipo_habitacion_reserva_id && (
              <p className="mt-1 text-sm text-red-500">{errors.tipo_habitacion_reserva_id}</p>
            )}
          </div>

          {/* ── PASO 2: Tiempo + Precio — aparece al seleccionar nombre ── */}
          {nombreSeleccionado && (
            <div className="bg-blue-50 border-2 border-blue-100 rounded-lg p-4 space-y-3">
              <p className="text-sm font-semibold text-blue-800 flex items-center gap-2">
                <Clock className="w-4 h-4" /> Tiempo y precio
              </p>

              <div className="grid grid-cols-2 gap-4">

                {/* Select de tiempo */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Tiempo <span className="text-red-500">*</span>
                  </label>
                  {opcionesMinutos.length > 0 ? (
                    <select
                      name="minutos"
                      value={formData.minutos}
                      onChange={handleChange}
                      className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none transition ${
                        errors.minutos ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'
                      }`}
                    >
                      <option value="">— Seleccionar —</option>
                      {opcionesMinutos.map(({ minutos, precio }) => (
                        <option key={minutos} value={minutos}>
                          {formatMinutos(minutos)} · ${Number(precio).toLocaleString('es-CO')}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200">
                      Sin precios configurados
                    </p>
                  )}
                  {errors.minutos && <p className="mt-1 text-sm text-red-500">{errors.minutos}</p>}
                </div>

                {/* Precio autocompletado y editable */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                    <DollarSign className="w-4 h-4" /> Precio
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-500 font-medium">$</span>
                    <input
                      type="number"
                      name="precio"
                      value={formData.precio}
                      onChange={handleChange}
                      min="0"
                      className="w-full pl-7 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition"
                      placeholder="0"
                    />
                  </div>
                  {formData.precio && (
                    <p className="mt-1 text-xs text-green-700 font-medium">
                      ${parseFloat(formData.precio).toLocaleString('es-CO')}
                    </p>
                  )}
                </div>
              </div>

              {/* Resumen */}
              {tipoSeleccionado && formData.minutos && formData.precio && (
                <div className="bg-white border border-blue-200 rounded-lg px-4 py-2 text-sm text-blue-900">
                  <span className="font-semibold">
                    {tipoSeleccionado.tipo_habitacion?.nombre || nombreSeleccionado}
                  </span>
                  {' · '}{formatMinutos(formData.minutos)}
                  {' · '}
                  <span className="font-semibold text-green-700">
                    ${parseFloat(formData.precio).toLocaleString('es-CO')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Cliente */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Nombre del cliente <span className="text-gray-400 font-normal">(opcional)</span>
              </label>
              <input type="text" name="nombre_cliente" value={formData.nombre_cliente}
                onChange={handleChange} placeholder="Juan Pérez"
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Teléfono</label>
              <input type="text" name="telefono" value={formData.telefono}
                onChange={handleChange} placeholder="300 123 4567"
                className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none transition ${
                  errors.telefono ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'
                }`} />
              {errors.telefono && <p className="mt-1 text-sm text-red-500">{errors.telefono}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Documento</label>
              <input type="text" name="documento" value={formData.documento}
                onChange={handleChange} placeholder="1234567890"
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Canal</label>
              <select name="canal" value={formData.canal} onChange={handleChange}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition">
                {CANALES.map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Metodo de pago</label>
              <select name="metodo_pago" value={formData.metodo_pago} onChange={handleChange}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition">
                {METODOS_PAGO.map(m => (
                  <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Valor pagado</label>
              <input type="number" name="valor_pagado" value={formData.valor_pagado}
                onChange={handleChange} min="0"
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Referencia</label>
              <input type="text" name="referencia_pago" value={formData.referencia_pago}
                onChange={handleChange} placeholder="Opcional"
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Fecha y hora de entrada <span className="text-red-500">*</span>
              </label>
              <input type="datetime-local" name="fecha_entrada" value={formData.fecha_entrada}
                onChange={handleChange}
                className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none transition ${
                  errors.fecha_entrada ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'
                }`} />
              {errors.fecha_entrada && <p className="mt-1 text-sm text-red-500">{errors.fecha_entrada}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Estado</label>
              <select name="estado" value={formData.estado} onChange={handleChange}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition">
                <option value="reservada">Reservada</option>
                {/*<option value="finalizada">Finalizada</option>*/}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Notas / Observaciones</label>
            <textarea name="notas" value={formData.notas} onChange={handleChange} rows={3}
              placeholder="Información adicional..."
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition resize-none" />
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

export default ReservaModal;
