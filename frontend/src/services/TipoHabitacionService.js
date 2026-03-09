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
  }
};

export default TipoHabitacionService;