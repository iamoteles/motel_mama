import { apiRequest } from './api';

const GastosProveedoresService = {
  // Listar todos los gastos de proveedores (opcional: filtro por arqueo)
  getGastos: async (arqueoId = null) => {
    try {
      const url = arqueoId ? `/gastos-proveedores?arqueo=${arqueoId}` : '/gastos-proveedores';
      const response = await apiRequest(url, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener gastos de proveedores:', error);
      return { success: false, error: error.message || 'Error al obtener gastos de proveedores' };
    }
  },

  // ✅ NUEVO: Obtener detalle de productos por id del gasto
  getDetalle: async (gastoId) => {
    try {
      const response = await apiRequest(`/gastos-proveedores/${gastoId}/detalle`, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener detalle del gasto:', error);
      return { success: false, error: error.message || 'Error al obtener detalle del gasto' };
    }
  },

  // Crear gasto de proveedor (solo cabecera)
  createGasto: async (gasto) => {
    try {
      const response = await apiRequest('/gastos-proveedores', {
        method: 'POST',
        body: JSON.stringify(gasto)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al crear gasto de proveedor:', error);
      return { success: false, error: error.message || 'Error al crear gasto de proveedor' };
    }
  },

  // Crear gasto + productos en un solo llamado
  createGastoConProductos: async (payload) => {
    try {
      const response = await apiRequest('/gastos-proveedores/con-productos', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al crear gasto con productos:', error);
      return { success: false, error: error.message || 'Error al crear gasto con productos' };
    }
  },

  // Eliminar gasto de proveedor
  deleteGasto: async (id) => {
    try {
      await apiRequest(`/gastos-proveedores/${id}`, { method: 'DELETE' });
      return { success: true };
    } catch (error) {
      console.error('Error al eliminar gasto de proveedor:', error);
      return { success: false, error: error.message || 'Error al eliminar gasto de proveedor' };
    }
  }
};

export default GastosProveedoresService;