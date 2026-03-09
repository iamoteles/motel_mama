import { apiRequest } from './api';

const CierreArqueoService = {
  getResumen: async (arqueoId) => {
    const [ventas, patio, egresos, creditos, cajaMenor] = await Promise.all([
      apiRequest(`/resumen-arqueo/ventas?arqueo=${arqueoId}`, { method: 'GET' }),
      apiRequest(`/resumen-arqueo/patio?arqueo=${arqueoId}`, { method: 'GET' }),
      apiRequest(`/resumen-arqueo/egresos?arqueo=${arqueoId}`, { method: 'GET' }),
      apiRequest(`/resumen-arqueo/creditos?arqueo=${arqueoId}`, { method: 'GET' }),
      apiRequest(`/caja-menor/total?arqueo=${arqueoId}`, { method: 'GET' })
    ]);

    return {
      ventas: ventas || 0,
      patio: patio || 0,
      egresos: egresos || 0,
      creditos: creditos || 0,
      cajaMenor: cajaMenor || 0
    };
  },

  guardarCierre: async (datosArqueo) => {
    try {
      const response = await apiRequest('/arqueo-cierre', {
        method: 'POST',
        body: JSON.stringify(datosArqueo),
        headers: {
          'Content-Type': 'application/json'
        }
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al guardar cierre:', error);
      return {
        success: false,
        error: error.message || 'Error al guardar cierre',
        status: error.status
      };
    }
  },

  // ✅ Nuevo método para actualizar el número de arqueo
  actualizarNumeroArqueo: async (nuevoNumero) => {
    try {
      const response = await apiRequest('/arqueo', {
        method: 'PUT',
        body: JSON.stringify({ numero: nuevoNumero }),
        headers: {
          'Content-Type': 'application/json'
        }
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al actualizar número de arqueo:', error);
      return {
        success: false,
        error: error.message || 'Error al actualizar arqueo',
        status: error.status
      };
    }
  },

  getDesgloseVentas: async (arqueoId) => {
    try {
      const response = await apiRequest(`/arqueo-cierre/${arqueoId}/sumas-ventas`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener desglose de ventas:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener desglose de ventas',
        status: error.status
      };
    }
  },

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
  }
};

export default CierreArqueoService;