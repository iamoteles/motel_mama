import { apiRequest } from './api';

const RegimenService = {
  getAll: async () => {
    try {
      const response = await apiRequest('/regimenes', { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener regimenes:', error);
      return { success: false, error: error.message || 'Error al obtener regimenes' };
    }
  },

  create: async (data) => {
    try {
      const response = await apiRequest('/regimenes', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al crear régimen:', error);
      return { success: false, error: error.message || 'Error al crear régimen' };
    }
  },

  update: async (id, data) => {
    try {
      const response = await apiRequest(`/regimenes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al actualizar régimen:', error);
      return { success: false, error: error.message || 'Error al actualizar régimen' };
    }
  },

  delete: async (id) => {
    try {
      await apiRequest(`/regimenes/${id}`, { method: 'DELETE' });
      return { success: true };
    } catch (error) {
      console.error('Error al eliminar régimen:', error);
      return { success: false, error: error.message || 'Error al eliminar régimen' };
    }
  }
};

export default RegimenService;