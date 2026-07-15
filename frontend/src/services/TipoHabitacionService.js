import { apiRequest } from './api';

const TipoHabitacionService = {
  // Listar tipos de habitación
  getTiposHabitacion: async (skip = 0, limit = 100) => {
    try {
      const response = await apiRequest(`/tipos-habitacion?skip=${skip}&limit=${limit}`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener tipos de habitación:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener tipos de habitación',
        status: error.status
      };
    }
  },

  // Crear tipo de habitación
  createTipoHabitacion: async (tipoData) => {
    try {
      const dataToSend = {
        nombre: String(tipoData.nombre),
        precios: tipoData.precios, // JSON object
        activo: parseInt(tipoData.activo)
      };

      const response = await apiRequest('/tipos-habitacion', {
        method: 'POST',
        body: JSON.stringify(dataToSend)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al crear tipo de habitación:', error);
      return {
        success: false,
        error: error.message || 'Error al crear tipo de habitación',
        status: error.status
      };
    }
  },

  // Actualizar tipo de habitación
  updateTipoHabitacion: async (id, tipoData) => {
    try {
      const dataToSend = {
        nombre: String(tipoData.nombre),
        precios: tipoData.precios,
        activo: parseInt(tipoData.activo)
      };

      const response = await apiRequest(`/tipos-habitacion/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dataToSend)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al actualizar tipo de habitación:', error);
      return {
        success: false,
        error: error.message || 'Error al actualizar tipo de habitación',
        status: error.status
      };
    }
  },

  // Eliminar tipo de habitación
  deleteTipoHabitacion: async (id) => {
    try {
      const response = await apiRequest(`/tipos-habitacion/${id}`, {
        method: 'DELETE'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al eliminar tipo de habitación:', error);
      return {
        success: false,
        error: error.message || 'Error al eliminar tipo de habitación',
        status: error.status
      };
    }
  },

   //Para reservas
   getTipos: async (skip = 0, limit = 100) => {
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
      console.error('Error al obtener tipos activos:', error);
      return { success: false, error: error.message || 'Error al obtener tipos activos', status: error.status };
    }
  },
 
  getTipo: async (id) => {
    try {
      const response = await apiRequest(`/tipo-habitacion-reserva/${id}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener tipo:', error);
      return { success: false, error: error.message || 'Error al obtener tipo', status: error.status };
    }
  },
 
  createTipo: async (tipoData) => {
    try {
      if (!tipoData.nombre) throw new Error('El nombre es requerido');
      const dataToSend = {
        nombre:  String(tipoData.nombre),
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
      console.error('Error al crear tipo:', error);
      return { success: false, error: error.message || 'Error al crear tipo', status: error.status };
    }
  },
 
  updateTipo: async (id, tipoData) => {
    try {
      if (!id) throw new Error('ID no proporcionado');
      const dataToSend = {
        nombre:  String(tipoData.nombre),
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
      console.error('Error al actualizar tipo:', error);
      return { success: false, error: error.message || 'Error al actualizar tipo', status: error.status };
    }
  },
 
  deleteTipo: async (id) => {
    try {
      if (!id) throw new Error('ID no proporcionado');
      const response = await apiRequest(`/tipo-habitacion-reserva/${id}`, { method: 'DELETE' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al eliminar tipo:', error);
      return { success: false, error: error.message || 'Error al eliminar tipo', status: error.status };
    }
  },
 
  desactivarTipo: async (id) => {
    try {
      if (!id) throw new Error('ID no proporcionado');
      const response = await apiRequest(`/tipo-habitacion-reserva/${id}/desactivar`, { method: 'PATCH' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al desactivar tipo:', error);
      return { success: false, error: error.message || 'Error al desactivar tipo', status: error.status };
    }
  },
 
  // Utilidades para manejar el JSON de precios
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
 
  // Retorna array ordenado: [{minutos: 68, precio: 20000}, ...]
  getOpcionesOrdenadas: (precios) => {
    const obj = TipoHabitacionReservaService.parsearPrecios(precios);
    return Object.entries(obj)
      .map(([k, v]) => ({ minutos: parseInt(k), precio: v }))
      .sort((a, b) => a.minutos - b.minutos);
  }
};

export default TipoHabitacionService;