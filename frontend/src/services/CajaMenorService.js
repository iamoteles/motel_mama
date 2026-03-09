import { apiRequest } from './api';

const CajaMenorService = {
  getAll: async () => {
    const arqueoId = parseInt(localStorage.getItem('numero_arqueo')) || null;
    if (!arqueoId) {
      console.warn('No hay número de arqueo en localStorage');
      return { success: false, error: 'Arqueo no definido' };
    }
    try {
      const response = await apiRequest(`/caja-menor?arqueo=${arqueoId}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener caja menor:', error);
      return { success: false, error: error.message || 'Error al obtener caja menor' };
    }
  },
  
  create: async (data) => {
    try {
      const response = await apiRequest('/caja-menor', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al crear caja menor:', error);
      return { success: false, error: error.message || 'Error al crear caja menor' };
    }
  },

  update: async (id, data) => {
    try {
      const response = await apiRequest(`/caja-menor/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al actualizar caja menor:', error);
      return { success: false, error: error.message || 'Error al actualizar caja menor' };
    }
  },

  delete: async (id) => {
    try {
      await apiRequest(`/caja-menor/${id}`, { method: 'DELETE' });
      return { success: true };
    } catch (error) {
      console.error('Error al eliminar caja menor:', error);
      return { success: false, error: error.message || 'Error al eliminar caja menor' };
    }
  }
};

export default CajaMenorService;