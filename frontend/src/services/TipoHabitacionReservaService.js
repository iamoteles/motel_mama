import { apiRequest } from './api';

const TipoHabitacionReservaService = {

  getTipos: async (skip = 0, limit = 1000) => {
    try {
      const response = await apiRequest(`/tipo-habitacion-reserva?skip=${skip}&limit=${limit}`, {
        method: 'GET'
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener tipos de habitación reserva:', error);
      return { success: false, error: error.message || 'Error al obtener tipos', status: error.status };
    }
  },

  getTiposActivos: async () => {
    try {
      const response = await apiRequest('/tipo-habitacion-reserva/activos', { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al obtener tipos activos', status: error.status };
    }
  },

  getTipo: async (id) => {
    try {
      const response = await apiRequest(`/tipo-habitacion-reserva/${id}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al obtener tipo', status: error.status };
    }
  },

  getPorTipoHabitacion: async (tipoHabitacionId) => {
    try {
      const response = await apiRequest(`/tipo-habitacion-reserva/por-tipo/${tipoHabitacionId}`, {
        method: 'GET'
      });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al obtener tipos por habitación', status: error.status };
    }
  },

  createTipo: async (tipoData) => {
    try {
      if (!tipoData.tipo_habitacion_id) throw new Error('El tipo de habitación es requerido');
      const dataToSend = {
        tipo_habitacion_id: parseInt(tipoData.tipo_habitacion_id),
        precios: typeof tipoData.precios === 'string'
          ? tipoData.precios
          : JSON.stringify(tipoData.precios || {}),
        activo: parseInt(tipoData.activo ?? 1)
      };
      const response = await apiRequest('/tipo-habitacion-reserva', {
        method: 'POST',
        body: JSON.stringify(dataToSend)
      });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al crear tipo', status: error.status };
    }
  },

  updateTipo: async (id, tipoData) => {
    try {
      if (!id) throw new Error('ID no proporcionado');
      const dataToSend = {
        tipo_habitacion_id: parseInt(tipoData.tipo_habitacion_id),
        precios: typeof tipoData.precios === 'string'
          ? tipoData.precios
          : JSON.stringify(tipoData.precios || {}),
        activo: parseInt(tipoData.activo ?? 1)
      };
      const response = await apiRequest(`/tipo-habitacion-reserva/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dataToSend)
      });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al actualizar tipo', status: error.status };
    }
  },

  deleteTipo: async (id) => {
    try {
      if (!id) throw new Error('ID no proporcionado');
      const response = await apiRequest(`/tipo-habitacion-reserva/${id}`, { method: 'DELETE' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al eliminar tipo', status: error.status };
    }
  },

  desactivarTipo: async (id) => {
    try {
      if (!id) throw new Error('ID no proporcionado');
      const response = await apiRequest(`/tipo-habitacion-reserva/${id}/desactivar`, { method: 'PATCH' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al desactivar tipo', status: error.status };
    }
  },

  // ── Utilidades ──────────────────────────────────────────────────
  parsearPrecios: (precios) => {
    if (!precios) return {};
    if (typeof precios === 'object') return precios;
    try { return JSON.parse(precios); } catch { return {}; }
  },

  getPrecioPorMinutos: (precios, minutos) => {
    const obj = TipoHabitacionReservaService.parsearPrecios(precios);
    const val = obj[String(minutos)];
    return val !== undefined ? val : null;
  },

  getOpcionesOrdenadas: (precios) => {
    const obj = TipoHabitacionReservaService.parsearPrecios(precios);
    return Object.entries(obj)
      .map(([k, v]) => ({ minutos: parseInt(k), precio: v }))
      .sort((a, b) => a.minutos - b.minutos);
  }
};

export default TipoHabitacionReservaService;