import { apiRequest } from './api';

const GastosEmpleadosService = {
  getGastos: async (arqueoId = null) => {
    try {
      const url = arqueoId ? `/gastos-empleados?arqueo=${arqueoId}` : '/gastos-empleados';
      const response = await apiRequest(url, { method: 'GET' });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener gastos de empleados:', error);
      return { success: false, error: error.message || 'Error al obtener gastos de empleados' };
    }
  },

  createGasto: async (gasto) => {
    try {
      const response = await apiRequest('/gastos-empleados', {
        method: 'POST',
        body: JSON.stringify(gasto)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al crear gasto de empleado:', error);
      return { success: false, error: error.message || 'Error al crear gasto de empleado' };
    }
  },

  deleteGasto: async (id) => {
    try {
      await apiRequest(`/gastos-empleados/${id}`, { method: 'DELETE' });
      return { success: true };
    } catch (error) {
      console.error('Error al eliminar gasto de empleado:', error);
      return { success: false, error: error.message || 'Error al eliminar gasto de empleado' };
    }
  }
};

export default GastosEmpleadosService;