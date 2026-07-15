import { apiRequest } from './api';

const UsuarioService = {
  // Listar usuarios
  getAll: async (skip = 0, limit = 100) => {
    try {
      const response = await apiRequest(`/usuarios?skip=${skip}&limit=${limit}`, {
        method: 'GET'
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener usuarios:', error);
      return { success: false, error: error.message || 'Error al obtener usuarios', status: error.status };
    }
  },

  // Obtener usuario por ID
  getById: async (id) => {
    try {
      const response = await apiRequest(`/usuarios/${id}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener usuario:', error);
      return { success: false, error: error.message || 'Error al obtener usuario', status: error.status };
    }
  },

  // Crear usuario
  create: async (usuarioData) => {
    try {
      const dataToSend = {
        nombre: String(usuarioData.nombre),
        email: String(usuarioData.email),
        password: String(usuarioData.password),
        activo: parseInt(usuarioData.activo),
        perfil_id: usuarioData.perfil_id ? parseInt(usuarioData.perfil_id) : null
      };

      const response = await apiRequest('/usuarios', {
        method: 'POST',
        body: JSON.stringify(dataToSend)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al crear usuario:', error);
      return { success: false, error: error.message || 'Error al crear usuario', status: error.status };
    }
  },

  // Actualizar usuario (PUT - sin contraseña)
  update: async (id, usuarioData) => {
    try {
      const dataToSend = {
        nombre: String(usuarioData.nombre),
        email: String(usuarioData.email),
        activo: parseInt(usuarioData.activo),
        perfil_id: usuarioData.perfil_id ? parseInt(usuarioData.perfil_id) : null
      };

      const response = await apiRequest(`/usuarios/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dataToSend)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al actualizar usuario:', error);
      return { success: false, error: error.message || 'Error al actualizar usuario', status: error.status };
    }
  },

  // Actualizar solo la contraseña (PATCH)
  updatePassword: async (id, newPassword) => {
    try {
      const response = await apiRequest(`/usuarios/${id}/password`, {
        method: 'PATCH',
        body: JSON.stringify({
          new_password: String(newPassword)
        })
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al actualizar contraseña:', error);
      return { success: false, error: error.message || 'Error al actualizar contraseña', status: error.status };
    }
  },

  // 🆕 Usuarios conectados en tiempo real (vía SSE)
  getConectados: async () => {
    try {
      const response = await apiRequest('/usuarios/conectados/lista', { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener usuarios conectados:', error);
      return { success: false, error: error.message || 'Error al obtener usuarios conectados', status: error.status };
    }
  },

  // Eliminar usuario
  delete: async (id) => {
    try {
      const response = await apiRequest(`/usuarios/${id}`, { method: 'DELETE' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
      return { success: false, error: error.message || 'Error al eliminar usuario', status: error.status };
    }
  }
};

export default UsuarioService;