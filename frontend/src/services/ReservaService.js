import { apiRequest } from './api';
import ArqueoService from './ArqueoService';

const ReservaService = {

  getReservas: async (skip = 0, limit = 1000) => {
    try {
      const response = await apiRequest(`/reservas?skip=${skip}&limit=${limit}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al obtener reservas', status: error.status };
    }
  },

  getReservasByEstado: async (estado) => {
    try {
      const response = await apiRequest(`/reservas/estado/${estado}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al filtrar reservas', status: error.status };
    }
  },

  getReservasByFecha: async (fecha) => {
    try {
      const response = await apiRequest(`/reservas/fecha/${fecha}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al obtener reservas por fecha', status: error.status };
    }
  },

  getReservasProximasPorTipo: async (tipoHabitacionId) => {
    try {
      const response = await apiRequest(`/reservas/proximas/tipo-habitacion/${tipoHabitacionId}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al obtener reservas proximas', status: error.status };
    }
  },

  buscarPorCliente: async (nombre) => {
    try {
      const response = await apiRequest(`/reservas/buscar?nombre=${encodeURIComponent(nombre)}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al buscar reservas', status: error.status };
    }
  },

  getReservaById: async (id) => {
    try {
      const response = await apiRequest(`/reservas/${id}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al obtener reserva', status: error.status };
    }
  },

  createReserva: async (reservaData) => {
    try {
      // 🆕 Validar arqueo activo (misma lógica que al facturar una habitación)
      const arqueoRes = await ArqueoService.getArqueoActivo();
      if (!arqueoRes.success) {
        return { success: false, error: 'No se pudo verificar el arqueo activo.' };
      }
      const arqueoActivo = arqueoRes.data.numero_arqueo;
      const arqueoLocal  = parseInt(localStorage.getItem('numero_arqueo')) || null;
      if (arqueoLocal !== arqueoActivo) {
        console.warn(`⚠️ Arqueo desactualizado: local=${arqueoLocal}, activo=${arqueoActivo}`);
        localStorage.setItem('numero_arqueo', arqueoActivo);
      }

      const dataToSend = {
        tipo_habitacion_reserva_id: parseInt(reservaData.tipo_habitacion_reserva_id),
        minutos:        parseInt(reservaData.minutos),
        precio:         String(reservaData.precio),
        nombre_cliente: reservaData.nombre_cliente?.trim() || null,
        telefono:       reservaData.telefono?.trim()       || null,
        documento:      reservaData.documento?.trim()      || null,
        fecha_entrada:  reservaData.fecha_entrada,
        canal:          reservaData.canal  || 'interno',
        estado:         reservaData.estado || 'reservada',
        metodo_pago:    reservaData.metodo_pago || 'sin_pago',
        referencia_pago: reservaData.referencia_pago?.trim() || null,
        valor_pagado:   String(reservaData.valor_pagado || '0'),
        notas:          reservaData.notas?.trim()          || null,
        arqueo:         arqueoActivo  // 🆕 se guarda el arqueo vigente al momento de reservar
      };
      const response = await apiRequest('/reservas', {
        method: 'POST',
        body: JSON.stringify(dataToSend)
      });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al crear reserva', status: error.status };
    }
  },

  updateReserva: async (id, reservaData) => {
    try {
      const dataToSend = {
        tipo_habitacion_reserva_id: parseInt(reservaData.tipo_habitacion_reserva_id),
        minutos:        parseInt(reservaData.minutos),
        precio:         String(reservaData.precio),
        nombre_cliente: reservaData.nombre_cliente?.trim() || null,
        telefono:       reservaData.telefono?.trim()       || null,
        documento:      reservaData.documento?.trim()      || null,
        fecha_entrada:  reservaData.fecha_entrada,
        canal:          reservaData.canal,
        estado:         reservaData.estado,
        metodo_pago:    reservaData.metodo_pago || 'sin_pago',
        referencia_pago: reservaData.referencia_pago?.trim() || null,
        valor_pagado:   String(reservaData.valor_pagado || '0'),
        notas:          reservaData.notas?.trim()          || null
      };
      const response = await apiRequest(`/reservas/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dataToSend)
      });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al actualizar reserva', status: error.status };
    }
  },

  finalizarReserva: async (id) => {
    try {
      const response = await apiRequest(`/reservas/${id}/finalizar`, { method: 'PATCH' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al finalizar reserva', status: error.status };
    }
  },

  deleteReserva: async (id) => {
    try {
      const response = await apiRequest(`/reservas/${id}`, { method: 'DELETE' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al eliminar reserva', status: error.status };
    }
  },

  getTotalPagadoPorArqueo: async (arqueo) => {
    try {
      const response = await apiRequest(`/reservas/total-pagado/arqueo/${arqueo}`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      return { success: false, error: error.message || 'Error al obtener total pagado de reservas', status: error.status };
    }
  },

  getTiposHabitacion: async (skip = 0, limit = 100) => {
    try {
      const response = await apiRequest(`/tipo-habitacion?skip=${skip}&limit=${limit}`, {
        method: 'GET'
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener tipos de habitación:', error);
      return { success: false, error: error.message || 'Error al obtener tipos de habitación', status: error.status };
    }
  },
 
  getTiposHabitacionActivos: async () => {
    try {
      const response = await apiRequest('/tipo-habitacion/activos', { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener tipos activos:', error);
      return { success: false, error: error.message || 'Error al obtener tipos activos', status: error.status };
    }
  },
 
  parsearPrecios: (precios) => {
    if (!precios) return {};
    if (typeof precios === 'object') return precios;
    try { return JSON.parse(precios); } catch { return {}; }
  }
};

export default ReservaService;