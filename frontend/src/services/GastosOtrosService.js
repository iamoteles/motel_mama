import { apiRequest } from './api';

const GastosOtrosService = {
  getGastos: async (arqueoId = null) => {
    try {
      const url = arqueoId ? `/gastos-otros?arqueo=${arqueoId}` : '/gastos-otros';
      const response = await apiRequest(url, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener gastos varios:', error);
      return { success: false, error: error.message || 'Error al obtener gastos varios' };
    }
  },

  getGastosConFiltros: async (queryString) => {
    try {
      const response = await apiRequest(`/gastos-otros/filtro?${queryString}`, { method: 'GET' });
      return { success: true, data: response.items || response, total: response.total || 0 };
    } catch (error) {
      console.error('Error al filtrar gastos:', error);
      return { success: false, error: error.message || 'Error al filtrar gastos' };
    }
  },

  createGasto: async (gasto) => {
    try {
      const response = await apiRequest('/gastos-otros', {
        method: 'POST',
        body: JSON.stringify(gasto)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al crear gasto varios:', error);
      return { success: false, error: error.message || 'Error al crear gasto varios' };
    }
  },

  exportar: async (formato, fechaDesde, fechaHasta, idTipoGasto) => {
    try {
      const params = new URLSearchParams();
      if (fechaDesde) params.append('fecha_desde', fechaDesde);
      if (fechaHasta) params.append('fecha_hasta', fechaHasta);
      if (idTipoGasto) params.append('id_tipo_gasto', idTipoGasto);
      params.append('formato', formato);

      // Obtener el token
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      // Hacer petición con autenticación
      const response = await fetch(`/api/gastos-otros/exportar?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Error ${response.status}`);
      }

      // Obtener blob y descargar
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Extensión según formato
      const extension = formato === 'excel' ? 'xlsx' : formato === 'pdf' ? 'pdf' : 'csv';
      link.download = `gastos_varios_${fechaDesde || 'inicio'}_a_${fechaHasta || 'hoy'}.${extension}`;
      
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

  deleteGasto: async (id) => {
    try {
      await apiRequest(`/gastos-otros/${id}`, { method: 'DELETE' });
      return { success: true };
    } catch (error) {
      console.error('Error al eliminar gasto varios:', error);
      return { success: false, error: error.message || 'Error al eliminar gasto varios' };
    }
  },

  enviarEmail: async (destinatarios, mensaje, fechaDesde, fechaHasta, idTipoGasto) => {
    try {
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      const body = {
        destinatarios,
        mensaje: mensaje || '',
        fecha_desde: fechaDesde,
        fecha_hasta: fechaHasta,
        id_tipo_gasto: idTipoGasto
      };

      const response = await fetch('/api/gastos-otros/enviar-email', {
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

  programarReporte: async (frecuencia, emails, hora, idTipoGasto) => {
    try {
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      const body = {
        frecuencia,
        emails,
        hora,
        id_tipo_gasto: idTipoGasto
      };

      const response = await fetch('/api/gastos-otros/programar-reporte', {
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

export default GastosOtrosService;