import { apiRequest } from './api';

const HabitacionesService = {
  /**
   * Obtener todas las habitaciones con su estado actual
   * GET /habitaciones/estado
   */
  getAllEstados: async () => {
    try {
      const response = await apiRequest('/habitaciones/estado', {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener estados:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener estados de habitaciones',
        status: error.status
      };
    }
  },

  /**
   * Ocupar una habitación (marcarla como ocupada)
   * POST /habitaciones/{id}/ocupar
   */
  ocuparHabitacion: async (idHabitacion, idUsuario) => {
    try {
      const response = await apiRequest(`/habitaciones/${idHabitacion}/ocupar/${idUsuario}`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al ocupar habitación:', error);
      return {
        success: false,
        error: error.message || 'Error al ocupar habitación',
        status: error.status
      };
    }
  },

  ocuparHabitacionConReserva: async (idHabitacion, idUsuario, { reservaId = null, ignorarReserva = false } = {}) => {
    try {
      const params = new URLSearchParams();
      if (reservaId) params.set('reserva_id', reservaId);
      if (ignorarReserva) params.set('ignorar_reserva', 'true');
      const query = params.toString() ? `?${params.toString()}` : '';
      const response = await apiRequest(`/habitaciones/${idHabitacion}/ocupar-reserva/${idUsuario}${query}`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al ocupar habitacion con reserva:', error);
      return {
        success: false,
        error: error.data?.detail?.message || error.message || 'Error al ocupar habitacion',
        reservas: error.data?.detail?.reservas || [],
        status: error.status
      };
    }
  },

  /**
   * Actualizar estado de una habitación
   * PUT /habitaciones/{id}/estado?status=available|occupied|cleaning
   */
  actualizarEstado: async (idHabitacion, status) => {
    try {
      const response = await apiRequest(`/habitaciones/${idHabitacion}/estado?status=${status}`, {
        method: 'PUT'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al actualizar estado:', error);
      return {
        success: false,
        error: error.message || 'Error al actualizar estado',
        status: error.status
      };
    }
  },

  /**
   * Obtener productos temporales de una habitación
   * GET /habitaciones/{id}/productos
   */
  getProductosTemp: async (idHabitacion) => {
    try {
      const response = await apiRequest(`/habitaciones/${idHabitacion}/productos`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener productos temporales:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener productos temporales',
        status: error.status
      };
    }
  },

  /**
   * Guardar productos temporalmente (botón Guardar)
   * POST /habitaciones/{id}/productos
   * @param {number} idHabitacion 
   * @param {Array} productos - [{ code, description, quantity, price }]
   */
  guardarProductosTemp: async (idHabitacion, productos) => {
    try {
      const response = await apiRequest(`/habitaciones/${idHabitacion}/productos`, {
        method: 'POST',
        body: JSON.stringify(productos)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al guardar productos temporales:', error);
      return {
        success: false,
        error: error.message || 'Error al guardar productos temporales',
        status: error.status
      };
    }
  },

  /**
   * Limpiar productos temporales de una habitación
   * DELETE /habitaciones/{id}/productos
   */
  limpiarProductosTemp: async (idHabitacion) => {
    try {
      const response = await apiRequest(`/habitaciones/${idHabitacion}/productos`, {
        method: 'DELETE'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al limpiar productos temporales:', error);
      return {
        success: false,
        error: error.message || 'Error al limpiar productos temporales',
        status: error.status
      };
    }
  },

  /**
 * Guardar(actualiza) estado de Amanecida en la base de datos
 */
  guardarAmanecida: async (id_habitacion, precio) => {
    try {
      const response = await apiRequest(`/habitaciones/${id_habitacion}/amanecida?amanecida_activa=1&amanecida_precio=${precio}`, {
        method: 'PUT',
      });
      return { 
        success: true, 
        data: response 
      };
    } catch (error) {
      console.error('Error al actualizar(crear) amanecida:', error);
      return { 
        success: false, 
        error: error.message || 'Error al actualizar(crear) amanecida',
        estatus: error.status
      };
    }
  },

  /**
 * Eliminar(actualiza) estado de Amanecida
 */
  eliminarAmanecida: async (id_habitacion) => {
    try {
      const response = await apiRequest(`/habitaciones/${id_habitacion}/amanecida?amanecida_activa=0&amanecida_precio=null`, {
        method: 'PUT',
      });
      return { 
        success: true, 
        data: response 
      };
    } catch (error) {
      console.error('Error al actualizar(eliminar) amanecida:', error);
      return { 
        success: false, 
        error: error.message || 'Error al actualizar(eliminar) amanecida',
        estatus: error.status
      };
    }
  },

  /**
   * Obtiene(actualiza) estado de Amanecida
  */  
  obtenerAmanecida: async (id_habitacion) => {
    try {
      const response = await apiRequest(`/habitaciones/${id_habitacion}/amanecida`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener estados:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener estados de habitaciones',
        status: error.status
      };
    }
  },

  /**
   * Registrar habitación eliminada
   * POST /habitaciones/eliminadas
  */
  registrarEliminada: async (id_habitacion, eliminada) => {
    try {
      const response = await apiRequest('/habitaciones/eliminadas', {
        method: 'POST',
        body: JSON.stringify({
          id_habitacion: id_habitacion,
          eliminada: eliminada,
          arqueo: 0
        })
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al registrar habitación eliminada:', error);
      return {
        success: false,
        error: error.message || 'Error al registrar habitación eliminada',
        status: error.status
      };
    }
  },

  /**
   * BLOQUEAR HABITACIÓN
  */
  bloquearHabitacion: async (habitacionId, userEmail) => {
    try {
      const response = await apiRequest(  // ✅ Cambiar de 'api' a 'apiRequest'
        `/habitaciones/${habitacionId}/lock?user_email=${encodeURIComponent(userEmail)}`,
        {
          method: 'POST'
        }
      );
      return {
        success: true,
        data: response
      };
    } catch (error) {
      if (error.status === 423) {
        const lockedBy = error.detail?.locked_by || 'otro usuario';
        throw new Error(`Esta habitación está siendo facturada por ${lockedBy}`);
      }
      
      console.error('Error bloqueando habitación:', error);
      throw new Error(error.message || 'Error al bloquear habitación');
    }
  },

  /**
   * DESBLOQUEAR HABITACIÓN
  */
  desbloquearHabitacion: async (habitacionId, userEmail) => {
    try {
      const response = await apiRequest(  // ✅ Cambiar de 'api' a 'apiRequest'
        `/habitaciones/${habitacionId}/lock?user_email=${encodeURIComponent(userEmail)}`,
        {
          method: 'DELETE'
        }
      );
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error desbloqueando habitación:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  },

  /**
   * VERIFICAR BLOQUEO
  */
  verificarBloqueo: async (habitacionId) => {
    try {
      const response = await apiRequest(  // ✅ Cambiar de 'api' a 'apiRequest'
        `/habitaciones/${habitacionId}/lock`,
        {
          method: 'GET'
        }
      );
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error verificando bloqueo:', error);
      return { 
        success: false,
        is_locked: false 
      };
    }
  },

  // OBTENER ESTADO CON USUARIO ACTIVO
  getEstadoHabitacion: async (idHabitacion) => {
    try {
      const response = await apiRequest(`/habitaciones/${idHabitacion}/estado`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener estado:', error);
      return {
        success: false,
        error: error.message
      };
    }
  },

  // GUARDAR ELIMINACIÓN EN HISTORIAL
  guardarEliminacionHistorial: async (data) => {
    try {
      const response = await apiRequest('/habitaciones/historial/eliminacion', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error guardando eliminación en historial:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
};

export default HabitacionesService;
