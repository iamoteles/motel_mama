import { apiRequest } from './api';

const ArqueoService = {
  getArqueoActivo: async () => {
    try {
      const res = await apiRequest('/arqueo/activo', { method: 'GET' });
      return { success: true, data: res }; // { numero_arqueo: 42 }
    } catch (err) {
      console.error('Error al obtener arqueo activo:', err);
      return { success: false, error: err.message };
    }
  },
  
  getTotalCaja: async (arqueoId) => {
    try {
      const res = await apiRequest(`/arqueo/total-caja?arqueo=${arqueoId}`, { method: 'GET' });
      return { success: true, data: res };
    } catch (err) {
      console.error('Error al obtener total de caja:', err);
      return { success: false, error: err.message || 'Error al obtener total de caja' };
    }
  },

  getArqueosPorRango: async (fechaInicio, fechaFin) => {
    try {
      const res = await apiRequest(
        `/arqueo-cierre/rango-fechas?fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`, 
        { method: 'GET' }
      );
      return { success: true, data: res };
    } catch (err) {
      console.error('Error al obtener arqueos por rango:', err);
      return { success: false, error: err.message || 'Error al obtener arqueos por rango de fechas' };
    }
  },

  getConsolidado: async (numArqueo) => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }
      
      const response = await fetch(`/api/arqueo/consolidado?arqueo=${numArqueo}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }
      
      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      console.error('Error al obtener consolidado:', error);
      return { success: false, error: error.message };
    }
  },

  enviarConsolidadoPorEmail: async (numArqueo, cuadreManual, destinatarios, mensaje) => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }
      
      const body = {
        arqueo_id: numArqueo,
        cuadre_manual: cuadreManual, 
        destinatarios: Array.isArray(destinatarios) ? destinatarios : [destinatarios],
        mensaje: mensaje || ''
      };

      const response = await fetch('/api/arqueo/enviar-consolidado-email', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error al enviar email:', error);
      return { success: false, error: error.message };
    }
  },

  exportar: async (formato, fechaDesde, fechaHasta) => {
    try {
      const params = new URLSearchParams();
      params.append('formato', formato);
      if (fechaDesde) params.append('fecha_desde', fechaDesde);
      if (fechaHasta) params.append('fecha_hasta', fechaHasta);

      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      const response = await fetch(`/api/arqueo-cierre/exportar?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const extension = formato === 'excel' ? 'xlsx' : formato === 'pdf' ? 'pdf' : 'csv';
      link.download = `arqueos_${fechaDesde || 'inicio'}_a_${fechaHasta || 'hoy'}.${extension}`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      return { success: true };
    } catch (error) {
      console.error('Error al exportar:', error);
      return { success: false, error: error.message || 'Error al exportar' };
    }
  },

  enviarEmail: async (destinatarios, mensaje, fechaDesde, fechaHasta) => {
    try {
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      const body = {
        destinatarios,
        mensaje: mensaje || '',
        fecha_desde: fechaDesde,
        fecha_hasta: fechaHasta
      };

      const response = await fetch('/api/arqueo-cierre/enviar-email', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Error al enviar email:', error);
      return { success: false, error: error.message || 'Error al enviar email' };
    }
  },

  programarReporte: async (frecuencia, emails, hora) => {
    try {
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      const body = {
        frecuencia,
        emails,
        hora
      };

      const response = await fetch('/api/arqueo-cierre/programar-reporte', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Error al programar reporte:', error);
      return { success: false, error: error.message || 'Error al programar reporte' };
    }
  }
};

export default ArqueoService;