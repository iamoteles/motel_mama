import { apiRequest } from './api';

const VentaService = {
  /**
   * Facturar una habitación (crear venta)
   * POST /ventas/facturar
   * @param {Object} data - Datos de la venta
   */
  facturar: async (data) => {
    try {
      const ventaData = {
        id_habitacion: parseInt(data.id_habitacion),
        entryTime: String(data.entryTime),
        exitTime: String(data.exitTime),
        duration: parseInt(data.duration),
        hourlyRate: parseFloat(data.hourlyRate),
        efectivo: parseFloat(data.efectivo),
        nequi: parseFloat(data.nequi),
        datafono: parseFloat(data.datafono),
        amanecida_activa: parseInt(data.isAmanecida),
        arqueo: parseInt(localStorage.getItem('numero_arqueo')) || 0,
        products: data.products.map(p => ({
          code: String(p.code),
          description: String(p.description || ''),
          quantity: parseInt(p.quantity),
          price: parseFloat(p.price)
        }))
      };

      const response = await apiRequest('/ventas/facturar', {
        method: 'POST',
        body: JSON.stringify(ventaData)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al facturar:', error);
      return {
        success: false,
        error: error.message || 'Error al facturar habitación',
        status: error.status
      };
    }
  },

  /**
   * Obtener historial de ventas
   * GET /ventas
   * @param {string} fechaInicio - Formato ISO: '2025-11-01T00:00:00'
   * @param {string} fechaFin - Formato ISO: '2025-11-30T23:59:59'
   */
  getVentas: async (fechaInicio = null, fechaFin = null) => {
    try {
      let url = '/ventas';
      const params = [];
      
      if (fechaInicio) params.push(`fecha_inicio=${fechaInicio}`);
      if (fechaFin) params.push(`fecha_fin=${fechaFin}`);
      
      if (params.length > 0) {
        url += '?' + params.join('&');
      }

      const response = await apiRequest(url, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener ventas:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener ventas',
        status: error.status
      };
    }
  },

  /**
   * Obtener detalle completo de una venta
   * GET /ventas/{id}/detalle
   */
  getVentaDetalle: async (idVenta) => {
    try {
      const response = await apiRequest(`/ventas/${idVenta}/detalle`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener detalle de venta:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener detalle de venta',
        status: error.status
      };
    }
  },

  /**
   * Obtener ventas filtradas por número de arqueo
   * GET /ventas/por-arqueo/{arqueo}
   * @param {number} arqueo - Número de arqueo
   */
  getVentasPorArqueo: async (arqueo) => {
    try {
      const response = await apiRequest(`/ventas/por-arqueo/${arqueo}`, {
        method: 'GET'
      });
      return {
        success: true,
        data: Array.isArray(response) ? response : []
      };
    } catch (error) {
      console.error('Error al obtener ventas por arqueo:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener ventas por arqueo',
        data: [],
        status: error.status
      };
    }
  },

  /**
   * Obtener historial de habitaciones con filtros
   * GET /habitaciones/historial
   * @param {Object} filtros - { fecha_inicio, fecha_fin, arqueo, accion }
   */
  getHistorialHabitaciones: async (filtros) => {
    try {
      const params = new URLSearchParams();
      
      // Si hay arqueo, solo se usa arqueo (no fechas)
      if (filtros.arqueo) {
        params.append('arqueo', filtros.arqueo);
      } else {
        // Si no hay arqueo, se usan las fechas
        if (filtros.fecha_inicio) params.append('fecha_inicio', filtros.fecha_inicio);
        if (filtros.fecha_fin) params.append('fecha_fin', filtros.fecha_fin);
      }
      
      // La acción se puede usar con cualquier combinación
      if (filtros.accion) params.append('accion', filtros.accion);
      
      const url = `/habitaciones/historial${params.toString() ? '?' + params.toString() : ''}`;

      const response = await apiRequest(url, {
        method: 'GET'
      });
      
      return {
        success: true,
        data: response.data || []
      };
    } catch (error) {
      console.error('Error al obtener historial de habitaciones:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener historial',
        data: [],
        status: error.status
      };
    }
  },

  /**
   * Exportar historial de habitaciones
   * GET /habitaciones/historial/exportar
   * @param {string} formato - 'csv', 'excel', 'pdf'
   * @param {string} fechaInicio 
   * @param {string} fechaFin 
   * @param {number} arqueo 
   * @param {string} accion 
   */
  exportarHistorial: async (formato, fechaInicio, fechaFin, arqueo, accion) => {
    try {
      const params = new URLSearchParams();
      
      if (arqueo) {
        params.append('arqueo', arqueo);
      } else {
        if (fechaInicio) params.append('fecha_inicio', fechaInicio);
        if (fechaFin) params.append('fecha_fin', fechaFin);
      }
      
      if (accion) params.append('accion', accion);
      params.append('formato', formato);

      // Obtener el token
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      // Hacer petición con autenticación
      const response = await fetch(`/api/habitaciones/historial/exportar?${params}`, {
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
      const filename = arqueo 
        ? `historial_habitaciones_arqueo_${arqueo}.${extension}`
        : `historial_habitaciones_${fechaInicio || 'inicio'}_a_${fechaFin || 'hoy'}.${extension}`;
      
      link.download = filename;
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

  /**
   * Enviar historial por email
   * POST /habitaciones/historial/enviar-email
   * @param {Array} destinatarios - Lista de emails
   * @param {string} mensaje - Mensaje personalizado
   * @param {string} fechaInicio - Fecha inicio
   * @param {string} fechaFin - Fecha fin
   * @param {string} arqueo - Número de arqueo
   * @param {string} accion - Tipo de acción
   */
  enviarEmailHistorial: async (destinatarios, mensaje, fechaInicio, fechaFin, arqueo, accion) => {
    try {
      const response = await apiRequest('/habitaciones/historial/enviar-email', {
        method: 'POST',
        body: JSON.stringify({
          destinatarios,
          mensaje,
          fecha_inicio: arqueo ? null : fechaInicio,
          fecha_fin: arqueo ? null : fechaFin,
          arqueo: arqueo || null,
          accion: accion || null
        })
      });
      
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al enviar email:', error);
      return {
        success: false,
        error: error.message || 'Error al enviar email',
        status: error.status
      };
    }
  },

  /**
   * Programar reporte automático de historial
   * POST /habitaciones/historial/programar
   * @param {string} frecuencia - Frecuencia del reporte (diario, semanal, mensual)
   * @param {Array} emails - Lista de emails
   * @param {string} hora - Hora de envío
   * @param {string} arqueo - Número de arqueo
   * @param {string} accion - Tipo de acción
   */
  programarReporteHistorial: async (frecuencia, emails, hora, arqueo, accion) => {
    try {
      const response = await apiRequest('/habitaciones/historial/programar', {
        method: 'POST',
        body: JSON.stringify({
          frecuencia,
          emails,
          hora,
          arqueo: arqueo || null,
          accion: accion || null
        })
      });
      
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al programar reporte:', error);
      return {
        success: false,
        error: error.message || 'Error al programar reporte',
        status: error.status
      };
    }
  }
};

export default VentaService;