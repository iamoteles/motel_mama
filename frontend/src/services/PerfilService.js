import { apiRequest } from './api';

const PerfilService = {
  getAll: async (skip = 0, limit = 100) => {
    try {
      const response = await apiRequest(`/perfiles?skip=${skip}&limit=${limit}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener perfiles:', error);
      return { success: false, error: error.message || 'Error al obtener perfiles', status: error.status };
    }
  },

  getById: async (id) => {
    try {
      const response = await apiRequest(`/perfiles/${id}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener perfil:', error);
      return { success: false, error: error.message || 'Error al obtener perfil', status: error.status };
    }
  },

  create: async (perfilData) => {
    try {
      const dataToSend = {
        data: {
          nombre: String(perfilData.nombre),
          descripcion: String(perfilData.descripcion || '')
        },
        permisos: perfilData.permisos || []
      };

      const response = await apiRequest('/perfiles', {
        method: 'POST',
        body: JSON.stringify(dataToSend)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al crear perfil:', error);
      return { success: false, error: error.message || 'Error al crear perfil', status: error.status };
    }
  },

  update: async (id, perfilData) => {
    try {
      const dataToSend = {
        data: {
          nombre: String(perfilData.nombre),
          descripcion: String(perfilData.descripcion || '')
        },
        permisos: perfilData.permisos || []
      };

      const response = await apiRequest(`/perfiles/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dataToSend)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al actualizar perfil:', error);
      return { success: false, error: error.message || 'Error al actualizar perfil', status: error.status };
    }
  },

  delete: async (id) => {
    try {
      await apiRequest(`/perfiles/${id}`, { method: 'DELETE' });
      return { success: true };
    } catch (error) {
      console.error('Error al eliminar perfil:', error);
      return { success: false, error: error.message || 'Error al eliminar perfil', status: error.status };
    }
  },

  //--Permisos--
  updatePermisos: async (perfilId, permisos) => {
    const response = await apiRequest(`/perfiles/${perfilId}/permisos`, {
      method: 'PUT',
      body: JSON.stringify(permisos)
    });
    return { success: true, data: response };
  },

  getPermisos: async (perfilId) => {
    const response = await apiRequest(`/perfiles/${perfilId}/permisos`, { method: 'GET' });
     // Si response es array → adaptamos
    if (Array.isArray(response)) {
      return { success: true, data: response };
    }
    return response; // si ya viene con success/data
  }
};

export default PerfilService;