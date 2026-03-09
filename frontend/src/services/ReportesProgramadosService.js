import { apiRequest } from './api';

const ReportesProgramadosService = {
  // Listar todos los reportes programados del sistema
  listarTodos: async () => {
    try {
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      const response = await fetch('/api/reportes-programados', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }

      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      console.error('Error al listar reportes programados:', error);
      return { success: false, error: error.message || 'Error al listar reportes programados' };
    }
  },

  // Cancelar un reporte programado
  cancelar: async (jobId) => {
    try {
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      const response = await fetch(`/api/reportes-programados/${jobId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Error al cancelar reporte programado:', error);
      return { success: false, error: error.message || 'Error al cancelar reporte programado' };
    }
  },

  // Pausar un reporte programado
  pausar: async (jobId) => {
    try {
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      const response = await fetch(`/api/reportes-programados/${jobId}/pausar`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Error al pausar reporte programado:', error);
      return { success: false, error: error.message || 'Error al pausar reporte programado' };
    }
  },

  // Reanudar un reporte programado
  reanudar: async (jobId) => {
    try {
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      const response = await fetch(`/api/reportes-programados/${jobId}/reanudar`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Error al reanudar reporte programado:', error);
      return { success: false, error: error.message || 'Error al reanudar reporte programado' };
    }
  }
};

export default ReportesProgramadosService;