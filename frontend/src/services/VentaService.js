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
        amanecida_activa: parseInt(data.amanecida_activa),
        reserva: parseInt(data.reserva),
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
  },

  /**
   * Obtener lista de productos para el select
   * GET /productos
   */
  getProductos: async () => {
    try {
      const response = await apiRequest('/productos', {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener productos:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener productos',
        status: error.status
      };
    }
  },

  /****************************************************************************
   * Obtener reporte de venta de productos (habitaciones + patio)
   * GET /ventas/productos/reporte
   * @param {Object} filtros - { fecha_inicio, fecha_fin, arqueo, producto_id }
   */
  getReporteVentaProductos: async (filtros) => {
    try {
      const params = new URLSearchParams();
      
      // Si hay arqueo, solo se usa arqueo (no fechas)
      if (filtros.arqueo) {
        params.append('arqueo', filtros.arqueo);
      } else {
        if (filtros.fecha_inicio) params.append('fecha_inicio', filtros.fecha_inicio);
        if (filtros.fecha_fin) params.append('fecha_fin', filtros.fecha_fin);
      }
      
      // producto_id ahora es String (no Integer)
      if (filtros.producto_id) params.append('producto_id', String(filtros.producto_id));
      
      const url = `/ventas/productos/reporte${params.toString() ? '?' + params.toString() : ''}`;

      const response = await apiRequest(url, {
        method: 'GET'
      });
      
      // La respuesta ahora incluye: cantidad_habitaciones, cantidad_patio, cantidad_total, total_venta
      return {
        success: true,
        data: response.data || [],
        filtros: response.filtros || {}
      };
    } catch (error) {
      console.error('Error al obtener reporte de venta productos:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener reporte',
        data: [],
        status: error.status
      };
    }
  },

  /**
   * Exportar reporte de venta de productos (habitaciones + patio)
   * GET /ventas/productos/exportar
   * @param {string} formato - 'csv', 'excel', 'pdf'
   * @param {string} fechaInicio 
   * @param {string} fechaFin 
   * @param {number} arqueo 
   * @param {string} productoId - Ahora es String (product_code)
   */
  exportarVentaProductos: async (formato, fechaInicio, fechaFin, arqueo, productoId) => {
    try {
      const params = new URLSearchParams();
      
      if (arqueo) {
        params.append('arqueo', arqueo);
      } else {
        if (fechaInicio) params.append('fecha_inicio', fechaInicio);
        if (fechaFin) params.append('fecha_fin', fechaFin);
      }
      
      // productoId ahora es String
      if (productoId) params.append('producto_id', String(productoId));
      params.append('formato', formato);

      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      const response = await fetch(`/api/ventas/productos/exportar?${params}`, {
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
      const filename = arqueo 
        ? `venta_productos_arqueo_${arqueo}.${extension}`
        : `venta_productos_${fechaInicio || 'inicio'}_a_${fechaFin || 'hoy'}.${extension}`;
      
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
   * Enviar reporte de venta productos por email (habitaciones + patio)
   * POST /ventas/productos/enviar-email
   */
  enviarEmailVentaProductos: async (destinatarios, mensaje, fechaInicio, fechaFin, arqueo, productoId) => {
    try {
      const response = await apiRequest('/ventas/productos/enviar-email', {
        method: 'POST',
        body: JSON.stringify({
          destinatarios,
          mensaje,
          fecha_inicio: arqueo ? null : fechaInicio,
          fecha_fin: arqueo ? null : fechaFin,
          arqueo: arqueo || null,
          producto_id: productoId ? String(productoId) : null  // Convertir a String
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
   * Programar reporte automático de venta productos (habitaciones + patio)
   * POST /ventas/productos/programar
   */
  programarReporteVentaProductos: async (frecuencia, emails, hora, arqueo, productoId) => {
    try {
      const response = await apiRequest('/ventas/productos/programar', {
        method: 'POST',
        body: JSON.stringify({
          frecuencia,
          emails,
          hora,
          arqueo: arqueo || null,
          producto_id: productoId ? String(productoId) : null  // Convertir a String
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
  },

  /****************************************************************************
 * Obtener reporte entradas habitaciones
 *  * GET /reportes/entradas-habitaciones/reporte
 * @param {Object} filtros - { fecha_inicio, fecha_fin, arqueos }
 */
  getReporteEntradasHabitaciones: async (filtros) => {
    try {
      const params = new URLSearchParams();
      
      if (filtros.arqueos) {
        params.append('arqueos', filtros.arqueos);
      } else {
        if (filtros.fecha_inicio) params.append('fecha_inicio', filtros.fecha_inicio);
        if (filtros.fecha_fin) params.append('fecha_fin', filtros.fecha_fin);
      }
      
      const url = `/reportes/entradas-habitaciones/reporte${params.toString() ? '?' + params.toString() : ''}`;

      const response = await apiRequest(url, { method: 'GET' });
      
      return {
        success: true,
        data: response.data || [],
        totales_generales: response.totales_generales || {},
        status: response.status
      };
    } catch (error) {
      console.error('Error al obtener reporte de entradas:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener reporte',
        data: [],
        status: error.status
      };
    }
  },

  /**
   * Exportar reporte de entradas por habitaciones
   * GET /reportes/entradas-habitaciones/exportar
   */
  exportarEntradasHabitaciones: async (formato, fechaInicio, fechaFin, arqueos) => {
    try {
      const params = new URLSearchParams();
      
      if (arqueos) {
        params.append('arqueos', arqueos);
      } else {
        if (fechaInicio) params.append('fecha_inicio', fechaInicio);
        if (fechaFin) params.append('fecha_fin', fechaFin);
      }
      params.append('formato', formato);

      const token = localStorage.getItem('access_token');
      if (!token) throw new Error('No se encontró el token de autenticación');

      const response = await fetch(`/api/reportes/entradas-habitaciones/exportar?${params}`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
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
      const filename = arqueos 
        ? `entradas_habitaciones_arqueos_${arqueos.replace(/,/g, '_')}.${extension}`
        : `entradas_habitaciones_${fechaInicio || 'inicio'}_a_${fechaFin || 'hoy'}.${extension}`;
      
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
   * Enviar reporte de entradas por email
   * POST /reportes/entradas-habitaciones/enviar-email
   */
  enviarEmailEntradasHabitaciones: async (destinatarios, mensaje, fechaInicio, fechaFin, arqueos) => {
    try {
      const response = await apiRequest('/reportes/entradas-habitaciones/enviar-email', {
        method: 'POST',
        body: JSON.stringify({
          destinatarios,
          mensaje,
          fecha_inicio: arqueos ? null : fechaInicio,
          fecha_fin: arqueos ? null : fechaFin,
          arqueos: arqueos || null
        })
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al enviar email:', error);
      return { success: false, error: error.message || 'Error al enviar email', status: error.status };
    }
  },

  /**
   * Programar reporte de entradas
   * POST /reportes/entradas-habitaciones/programar
   */
  programarReporteEntradasHabitaciones: async (frecuencia, emails, hora, arqueos) => {
    try {
      const response = await apiRequest('/reportes/entradas-habitaciones/programar', {
        method: 'POST',
        body: JSON.stringify({
          frecuencia,
          emails,
          hora,
          arqueos: arqueos || null
        })
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al programar reporte:', error);
      return { success: false, error: error.message || 'Error al programar reporte', status: error.status };
    }
  },

  /**
 * Obtener reporte de entradas mensual con tendencias
 * GET /reportes/entradas-mensual/reporte
 */
  getReporteEntradasMensual: async (filtros) => {
    try {
      const params = new URLSearchParams();
      
      if (filtros.mes_inicio) params.append('mes_inicio', filtros.mes_inicio);
      if (filtros.anio_inicio) params.append('anio_inicio', filtros.anio_inicio);
      if (filtros.mes_fin) params.append('mes_fin', filtros.mes_fin);
      if (filtros.anio_fin) params.append('anio_fin', filtros.anio_fin);
      
      const url = `/reportes/entradas-mensual/reporte${params.toString() ? '?' + params.toString() : ''}`;

      const response = await apiRequest(url, { method: 'GET' });
      
      return {
        success: true,
        data: response.data || [],
        total_general_entradas: response.total_general_entradas || 0,
        status: response.status
      };
    } catch (error) {
      console.error('Error al obtener reporte mensual:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener reporte',
        data: [],
        status: error.status
      };
    }
  },

  /**************************************************************
   * Exportar reporte de entradas mensual
   * GET /reportes/entradas-mensual/exportar
   */
  exportarEntradasMensual: async (formato, mesInicio, anioInicio, mesFin, anioFin) => {
    try {
      const params = new URLSearchParams();
      
      if (mesInicio) params.append('mes_inicio', mesInicio);
      if (anioInicio) params.append('anio_inicio', anioInicio);
      if (mesFin) params.append('mes_fin', mesFin);
      if (anioFin) params.append('anio_fin', anioFin);
      params.append('formato', formato);

      const token = localStorage.getItem('access_token');
      if (!token) throw new Error('No se encontró el token de autenticación');

      const response = await fetch(`/api/reportes/entradas-mensual/exportar?${params}`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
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
      const filename = `entradas_mensual_${new Date().toISOString().split('T')[0]}.${extension}`;
      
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
   * Enviar reporte mensual por email
   * POST /reportes/entradas-mensual/enviar-email
   */
  enviarEmailEntradasMensual: async (destinatarios, mensaje, mesInicio, anioInicio, mesFin, anioFin) => {
    try {
      const response = await apiRequest('/reportes/entradas-mensual/enviar-email', {
        method: 'POST',
        body: JSON.stringify({
          destinatarios,
          mensaje,
          mes_inicio: mesInicio ? parseInt(mesInicio) : null,
          anio_inicio: anioInicio ? parseInt(anioInicio) : null,
          mes_fin: mesFin ? parseInt(mesFin) : null,
          anio_fin: anioFin ? parseInt(anioFin) : null
        })
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al enviar email:', error);
      return { success: false, error: error.message || 'Error al enviar email', status: error.status };
    }
  },

  /**
   * Programar reporte mensual
   * POST /reportes/entradas-mensual/programar
   */
  programarReporteEntradasMensual: async (frecuencia, emails, hora) => {
    try {
      const response = await apiRequest('/reportes/entradas-mensual/programar', {
        method: 'POST',
        body: JSON.stringify({
          frecuencia,
          emails,
          hora
        })
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al programar reporte:', error);
      return { success: false, error: error.message || 'Error al programar reporte', status: error.status };
    }
  },

  /************************************************************************************************
 * Obtener resumen del dashboard
 * GET /dashboard/resumen
 * @param {number} dias - Período de análisis (7, 15, 30, 60, 90, 365)
 */
  getDashboardResumen: async (dias = 30) => {
    try {
      const url = `/dashboard/resumen?dias=${dias}`;

      const response = await apiRequest(url, {
        method: 'GET'
      });
      
      return {
        success: true,
        data: response,
        status: response.status
      };
    } catch (error) {
      console.error('Error al obtener dashboard:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener dashboard',
        data: null,
        status: error.status
      };
    }
  }
  
};

export default VentaService;
