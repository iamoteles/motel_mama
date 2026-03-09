import { apiRequest } from './api';

const EmpresaService = {
  getEmpresa: async () => {
    try {
      const response = await apiRequest('/empresa', { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener empresa:', error);
      return { success: false, error: error.message || 'Error al obtener empresa' };
    }
  },

  updateEmpresa: async (data) => {
    try {
      const response = await apiRequest('/empresa', {
        method: 'PUT',
        body: JSON.stringify(data)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al actualizar empresa:', error);
      return { success: false, error: error.message || 'Error al actualizar empresa' };
    }
  }
};

export default EmpresaService;