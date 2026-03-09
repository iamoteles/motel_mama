import { apiRequest } from './api';

const EmpleadoService = {
  // Listar empleados
  getEmpleados: async (skip = 0, limit = 100) => {
    try {
      const response = await apiRequest(`/empleados?skip=${skip}&limit=${limit}`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener empleados:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener empleados',
        status: error.status
      };
    }
  },

  // Lista empleados activos
  getEmpleadosActivos: async () => {
    try {
      const response = await apiRequest(`/empleados/activos`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener empleados:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener empleados',
        status: error.status
      };
    }
  },

  // Crear empleado
  createEmpleado: async (empleadoData) => {
    try {
      const dataToSend = {
        nombre: String(empleadoData.nombre),
        direccion: String(empleadoData.direccion),
        telefono: String(empleadoData.telefono),
        activo: parseInt(empleadoData.activo)
      };

      const response = await apiRequest('/empleados', {
        method: 'POST',
        body: JSON.stringify(dataToSend)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al crear empleado:', error);
      return {
        success: false,
        error: error.message || 'Error al crear empleado',
        status: error.status
      };
    }
  },

  // Actualizar empleado
  updateEmpleado: async (id, empleadoData) => {
    try {
      const dataToSend = {
        nombre: String(empleadoData.nombre),
        direccion: String(empleadoData.direccion),
        telefono: String(empleadoData.telefono),
        activo: parseInt(empleadoData.activo)
      };

      const response = await apiRequest(`/empleados/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dataToSend)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al actualizar empleado:', error);
      return {
        success: false,
        error: error.message || 'Error al actualizar empleado',
        status: error.status
      };
    }
  },

  // Eliminar empleado
  deleteEmpleado: async (id) => {
    try {
      const response = await apiRequest(`/empleados/${id}`, {
        method: 'DELETE'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al eliminar empleado:', error);
      return {
        success: false,
        error: error.message || 'Error al eliminar empleado',
        status: error.status
      };
    }
  }
};

export default EmpleadoService;