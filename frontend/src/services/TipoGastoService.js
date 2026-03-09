import { apiRequest } from './api';

const TipoGastoService = {
  // Listar tipos de gasto
  getTiposGasto: async (skip = 0, limit = 100) => {
    try {
      const response = await apiRequest(`/tipos-gasto?skip=${skip}&limit=${limit}`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener tipos de gasto:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener tipos de gasto',
        status: error.status
      };
    }
  },

  // Listar tipos de gasto activos
  getTiposGasto: async () => {
    try {
      const response = await apiRequest(`/tipos-gasto`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener tipos de gasto:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener tipos de gasto',
        status: error.status
      };
    }
  },

  // Listar tipos de gasto activos
  getTiposGastoActivos: async () => {
    try {
      const response = await apiRequest('/tipos-gasto/activos', {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener tipos de gasto activos:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener tipos de gasto activos',
        status: error.status
      };
    }
  },

  // Buscar tipo de gasto por nombre
  buscarTipoGasto: async (nombre) => {
    try {
      const response = await apiRequest(`/tipos-gasto/buscar?nombre=${encodeURIComponent(nombre)}`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al buscar tipo de gasto:', error);
      return {
        success: false,
        error: error.message || 'Error al buscar tipo de gasto',
        status: error.status
      };
    }
  },

  // Obtener un tipo de gasto por ID
  getTipoGasto: async (id) => {
    try {
      const response = await apiRequest(`/tipos-gasto/${id}`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener tipo de gasto:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener tipo de gasto',
        status: error.status
      };
    }
  },

  // Crear tipo de gasto
  createTipoGasto: async (tipoGastoData) => {
    try {
      const dataToSend = {
        nombre: String(tipoGastoData.nombre),
        activo: parseInt(tipoGastoData.activo)
      };

      const response = await apiRequest('/tipos-gasto', {
        method: 'POST',
        body: JSON.stringify(dataToSend)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al crear tipo de gasto:', error);
      return {
        success: false,
        error: error.message || 'Error al crear tipo de gasto',
        status: error.status
      };
    }
  },

  // Actualizar tipo de gasto
  updateTipoGasto: async (id, tipoGastoData) => {
    try {
      if (!id) {
        throw new Error('ID de tipo de gasto no proporcionado');
      }

      const dataToSend = {
        nombre: String(tipoGastoData.nombre),
        activo: parseInt(tipoGastoData.activo)
      };

      const response = await apiRequest(`/tipos-gasto/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dataToSend)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al actualizar tipo de gasto:', error);
      return {
        success: false,
        error: error.message || 'Error al actualizar tipo de gasto',
        status: error.status
      };
    }
  },

  // Eliminar tipo de gasto
  deleteTipoGasto: async (id) => {
    try {
      if (!id) {
        throw new Error('ID de tipo de gasto no proporcionado');
      }

      const response = await apiRequest(`/tipos-gasto/${id}`, {
        method: 'DELETE'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al eliminar tipo de gasto:', error);
      return {
        success: false,
        error: error.message || 'Error al eliminar tipo de gasto',
        status: error.status
      };
    }
  },

  // Desactivar tipo de gasto
  desactivarTipoGasto: async (id) => {
    try {
      if (!id) {
        throw new Error('ID de tipo de gasto no proporcionado');
      }

      const response = await apiRequest(`/tipos-gasto/${id}/desactivar`, {
        method: 'PATCH'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al desactivar tipo de gasto:', error);
      return {
        success: false,
        error: error.message || 'Error al desactivar tipo de gasto',
        status: error.status
      };
    }
  }
};

export default TipoGastoService;