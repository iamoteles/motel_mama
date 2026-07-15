// Configuración base de la API
const API_CONFIG = {
  baseURL: import.meta.env.VITE_API_URL || window.location.protocol + '//' + window.location.hostname + ':8000',
  endpoints: {
    login: '/auth/login',
    refresh: '/auth/refresh',
  }
};

const handleAuthError = () => {
  // Evita redirigir más de una vez
  if (window.location.pathname === '/login') return;

  alert('Tu sesión ha expirado. Serás redirigido al inicio de sesión.');
  localStorage.removeItem('access_token');
  localStorage.removeItem('initialPage');
  window.location.href = '/login';
};

// Función para hacer peticiones HTTP
export const apiRequest = async (endpoint, options = {}) => {
  const url = `${API_CONFIG.baseURL}${endpoint}`;
  
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  // Agregar token si existe
  const token = localStorage.getItem('access_token');
  if (token && !options.skipAuth) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  try {
    //console.log('Request:', url, config); // Debug
    const response = await fetch(url, config);

    // ✅ Manejo centralizado de 401, 403
    if (response.status === 401 || response.status === 403) {
      handleAuthError();
      throw { status: 401, message: 'Token inválido o expirado' };
    }

    // Intenta parsear la respuesta
    let data;
    try {
      data = await response.json();
    } catch (e) {
      data = null;
    }

    //console.log('Response:', response.status, data); // Debug

    if (!response.ok) {
      throw {
        status: response.status,
        message: data?.detail?.message || data?.detail || data?.message || 'Error en la peticion',
        data: data
      };
    }

    return data;
  } catch (error) {
    console.error('API Error:', error); // Debug
    throw error;
  }
};

export default API_CONFIG;
