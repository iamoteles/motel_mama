import { apiRequest } from './api';

const PatioService = {
  // Obtener número de arqueo del localStorage
  getNumeroArqueo: () => {
    const numeroArqueo = localStorage.getItem('numero_arqueo');
    return numeroArqueo ? parseInt(numeroArqueo) : null;
  },

  // Establecer número de arqueo en localStorage
  setNumeroArqueo: (numero) => {
    localStorage.setItem('numero_arqueo', numero.toString());
  },

  // Crear venta de patio
  createVentaPatio: async (ventaData) => {
    try {
      const numeroArqueo = PatioService.getNumeroArqueo();
      
      if (!numeroArqueo) {
        throw new Error('No hay número de arqueo activo');
      }

      // Calcular el total
      const total = ventaData.productos.reduce((sum, p) => sum + (p.price * p.cantidad), 0);

      const dataToSend = {
        id_producto: 0, // Se enviará el ID del primer producto o 0 si es múltiple
        cantidad: ventaData.productos.reduce((sum, p) => sum + p.cantidad, 0), // Total de productos
        total: total,
        arqueo: numeroArqueo
      };

      const response = await apiRequest('/patios', {
        method: 'POST',
        body: JSON.stringify(dataToSend)
      });

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al crear venta de patio:', error);
      return {
        success: false,
        error: error.message || 'Error al crear venta de patio',
        status: error.status
      };
    }
  },

  // Crear venta de patio con múltiples productos (mejor enfoque)
  createVentaPatioCompleta: async (productos, numeroArqueo = null) => {
    try {
      const arqueo = numeroArqueo || PatioService.getNumeroArqueo();
      
      if (!arqueo) {
        throw new Error('No hay número de arqueo activo');
      }

      const ventas = [];

      // Crear una venta por cada producto
      for (const producto of productos) {
        const dataToSend = {
          id_producto: parseInt(producto.code),
          cantidad: parseInt(producto.cantidad),
          valor: parseInt(producto.price),
          total: producto.total,
          arqueo: parseInt(arqueo)
        };

        const response = await apiRequest('/patios', {
          method: 'POST',
          body: JSON.stringify(dataToSend)
        });

        ventas.push(response);
      }

      return {
        success: true,
        data: ventas
      };
    } catch (error) {
      console.error('Error al crear venta de patio:', error);
      return {
        success: false,
        error: error.message || 'Error al crear venta de patio',
        status: error.status
      };
    }
  },

  // Listar ventas de patio
  /*getVentasPatio: async (skip = 0, limit = 100) => {
    try {
      const response = await apiRequest(`/patios?skip=${skip}&limit=${limit}`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener ventas de patio:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener ventas de patio',
        status: error.status
      };
    }
  },*/

  // Listar ventas de patio por arqueo
  getVentasPorArqueo: async (numeroArqueo) => {
    try {
      const response = await apiRequest(`/patios/${numeroArqueo}`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener ventas por arqueo:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener ventas por arqueo',
        status: error.status
      };
    }
  },

  // Eliminar venta de patio
  deleteVentaPatio: async (id) => {
    try {
      const response = await apiRequest(`/patios/${id}`, {
        method: 'DELETE'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al eliminar venta de patio:', error);
      return {
        success: false,
        error: error.message || 'Error al eliminar venta de patio',
        status: error.status
      };
    }
  },

  // Obtener total de ventas del día por arqueo
  getTotalVentasPorArqueo: async (numeroArqueo) => {
    try {
      const result = await PatioService.getVentasPorArqueo(numeroArqueo);
      if (result.success) {
        const total = result.data.reduce((sum, venta) => sum + parseFloat(venta.total || 0), 0);
        return {
          success: true,
          total: total,
          cantidad: result.data.length
        };
      }
      return {
        success: false,
        error: result.error
      };
    } catch (error) {
      console.error('Error al calcular total de ventas:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
};

export default PatioService;