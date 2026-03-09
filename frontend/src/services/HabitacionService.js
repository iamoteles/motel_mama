import { apiRequest } from './api';

const HabitacionService = {
  // Listar habitaciones
  getHabitaciones: async (skip = 0, limit = 100) => {
    try {
      const response = await apiRequest(`/habitacion?skip=${skip}&limit=${limit}`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener habitaciones:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener habitaciones',
        status: error.status
      };
    }
  },

  // Listar habitaciones activas
  getHabitacionesActivas: async () => {
    try {
      const response = await apiRequest('/habitacion/activos', {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener habitaciones activas:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener habitaciones activas',
        status: error.status
      };
    }
  },

  // Obtener una habitación por ID
  getHabitacion: async (id) => {
    try {
      const response = await apiRequest(`/habitacion/${id}`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener habitación:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener habitación',
        status: error.status
      };
    }
  },

  // Crear habitación
  createHabitacion: async (habitacionData) => {
    try {
      const dataToSend = {
        nombre: String(habitacionData.nombre),
        id_tipo_habitacion: parseInt(habitacionData.id_tipo_habitacion),
        activo: parseInt(habitacionData.activo)
      };

      const response = await apiRequest('/habitacion', {
        method: 'POST',
        body: JSON.stringify(dataToSend)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al crear habitación:', error);
      return {
        success: false,
        error: error.message || 'Error al crear habitación',
        status: error.status
      };
    }
  },

  // Actualizar habitación
  updateHabitacion: async (id, habitacionData) => {
    try {
      const dataToSend = {
        nombre: String(habitacionData.nombre),
        id_tipo_habitacion: parseInt(habitacionData.id_tipo_habitacion),
        activo: parseInt(habitacionData.activo)
      };

      const response = await apiRequest(`/habitacion/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dataToSend)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al actualizar habitación:', error);
      return {
        success: false,
        error: error.message || 'Error al actualizar habitación',
        status: error.status
      };
    }
  },

  // Eliminar habitación
  deleteHabitacion: async (id) => {
    try {
      const response = await apiRequest(`/habitacion/${id}`, {
        method: 'DELETE'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al eliminar habitación:', error);
      return {
        success: false,
        error: error.message || 'Error al eliminar habitación',
        status: error.status
      };
    }
  },

  // Desactivar habitación
  desactivarHabitacion: async (id) => {
    try {
      const response = await apiRequest(`/habitacion/${id}/desactivar`, {
        method: 'PATCH'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al desactivar habitación:', error);
      return {
        success: false,
        error: error.message || 'Error al desactivar habitación',
        status: error.status
      };
    }
  }
};

export default HabitacionService;