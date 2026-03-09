import { apiRequest } from './api';

const AuthService = {
  // Validar formato de email
  validateEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  // Login
  login: async (email, password) => {
    try {
      const response = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email,
          password: password
        }),
        skipAuth: true
      });

      // Guardar tokens en localStorage
      if (response.access_token) {
        localStorage.setItem('access_token', response.access_token);
      }
      if (response.refresh_token) {
        localStorage.setItem('refresh_token', response.refresh_token);
      }

      // 🆕 GUARDAR INFO DEL USUARIO (para sistema de locks)
      const userData = {
        id: response.user?.id || email, // Usar ID si existe, sino email
        email: email,
        nombre: response.user?.nombre || response.user?.name || email.split('@')[0],
        timestamp: new Date().toISOString()
      };
      
      localStorage.setItem('user_data', JSON.stringify(userData));

      // No guardamos user_info en localStorage, solo tokens
      // El usuario se obtiene fresco del backend con /auth/me
      return {
        success: true,
        user: response.user, // ← Lo devolvemos para usar en el login, pero no lo guardamos
        tokens: {
          access_token: response.access_token,
          refresh_token: response.refresh_token
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Error al iniciar sesión',
        status: error.status
      };
    }
  },

  // Función auxiliar para buscar arqueo
  buscarArqueo: async () => {
    try {
        const arqueoResponse = await apiRequest('/arqueo', {
        method: 'GET'
      });
      
      // Retornar directamente el número
      return arqueoResponse.numero || -1;
      
    } catch (error) {
        console.log("Error al obtener arqueo:", error);
        return -1;
    }
  },

  // Refrescar token
  refreshToken: async () => {
    try {
      const refreshToken = localStorage.getItem('refresh_token');
      
      if (!refreshToken) {
        throw new Error('No hay refresh token disponible');
      }

      const response = await apiRequest('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({
          refresh_token: refreshToken
        }),
        skipAuth: true
      });

      // Actualizar access token
      if (response.access_token) {
        localStorage.setItem('access_token', response.access_token);
      }

      return {
        success: true,
        access_token: response.access_token
      };
    } catch (error) {
      // Si falla el refresh, cerrar sesión
      AuthService.logout();
      return {
        success: false,
        error: error.message || 'Error al refrescar token'
      };
    }
  },

  // Logout
  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_info');
    localStorage.removeItem('user_data');
    localStorage.removeItem('numero_arqueo');
    localStorage.removeItem('initialPage');
    
    return true;
  },

  // Verificar si hay sesión activa
  isAuthenticated: () => {
    const token = localStorage.getItem('access_token');
    return !!token;
  },

  // Obtener usuario actual
  getCurrentUser: () => {
    return null; // ← Siempre null, usamos getMe() en su lugar
  },

  // Obtener usuario actual desde el backend (con permisos frescos)
  getMe: async () => {
    try {
      const response = await apiRequest('/auth/me', {
        method: 'GET'
      });
      return {
        success: true,
        user: response.user
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Error al obtener usuario'
      };
    }
  },

  // Verificar si el token está por vencer (implementación básica)
  isTokenExpiring: () => {
    // Aquí podrías decodificar el JWT y verificar el tiempo de expiración
    // Por ahora retornamos false
    return false;
  }
};

export default AuthService;