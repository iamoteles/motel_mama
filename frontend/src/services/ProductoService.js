import { apiRequest } from './api';

const ProductoService = {
  // Listar productos
  getProductos: async (skip = 0, limit = 1000) => {
    try {
      const response = await apiRequest(`/productos?skip=${skip}&limit=${limit}`, {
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

  // Listar solo productos activos (NUEVO)
  getProductosActivos: async () => {
    try {
      const response = await apiRequest('/productos/activos', {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al obtener productos activos:', error);
      return {
        success: false,
        error: error.message || 'Error al obtener productos activos',
        status: error.status
      };
    }
  },

  // Descontar stock cuando se vende (NUEVO)
  descontarStock: async (productoId, cantidad) => {
    try {
      const response = await apiRequest(`/productos/${productoId}/stock/reducir?cantidad=${parseInt(cantidad)}`, {
        method: 'PATCH'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al descontar stock:', error);
      return {
        success: false,
        error: error.message || 'Error al descontar stock',
        status: error.status
      };
    }
  },

  // Descontar CANTIDAD cuando se vende (NO stock)
  descontarCantidad: async (productoId, cantidad) => {
    try {
      const response = await apiRequest(`/productos/${productoId}/cantidad/reducir?cantidad=${parseInt(cantidad)}`, {
        method: 'PATCH'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al descontar cantidad:', error);
      return {
        success: false,
        error: error.message || 'Error al descontar cantidad',
        status: error.status
      };
    }
  },

  // Transferir de STOCK a CANTIDAD (de bodega a inventario)
  transferirStockACantidad: async (productoId, cantidad) => {
    try {
      const response = await apiRequest(`/productos/${productoId}/transferir-stock`, {
        method: 'POST',
        body: JSON.stringify({ cantidad: parseInt(cantidad) })
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al transferir stock:', error);
      return {
        success: false,
        error: error.message || 'Error al transferir stock',
        status: error.status
      };
    }
  },

  // Agregar stock cuando llega mercancía del proveedor
  agregarStock: async (productoId, cantidad) => {
    try {
      const response = await apiRequest(`/productos/${productoId}/stock/agregar?cantidad=${parseInt(cantidad)}`, {
        method: 'PATCH'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al agregar stock:', error);
      return {
        success: false,
        error: error.message || 'Error al agregar stock',
        status: error.status
      };
    }
  },

  // Crear producto
  createProducto: async (productoData) => {
    try {
      const dataToSend = {
        nombre: String(productoData.nombre),
        precio: String(productoData.precio),
        iva: parseInt(productoData.iva),
        cantidad: parseInt(productoData.cantidad),
        stock: parseInt(productoData.stock),
        activo: parseInt(productoData.activo)
      };

      const response = await apiRequest('/productos', {
        method: 'POST',
        body: JSON.stringify(dataToSend)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al crear producto:', error);
      return {
        success: false,
        error: error.message || 'Error al crear producto',
        status: error.status
      };
    }
  },

  // Actualizar producto
  updateProducto: async (id, productoData) => {
    try {
      const dataToSend = {
        nombre: String(productoData.nombre),
        precio: String(productoData.precio),
        iva: parseInt(productoData.iva),
        cantidad: parseInt(productoData.cantidad),
        stock: parseInt(productoData.stock),
        activo: parseInt(productoData.activo)
      };

      const response = await apiRequest(`/productos/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dataToSend)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al actualizar producto:', error);
      return {
        success: false,
        error: error.message || 'Error al actualizar producto',
        status: error.status
      };
    }
  },

  // Eliminar producto
  deleteProducto: async (id) => {
    try {
      const response = await apiRequest(`/productos/${id}`, {
        method: 'DELETE'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Error al eliminar producto:', error);
      return {
        success: false,
        error: error.message || 'Error al eliminar producto',
        status: error.status
      };
    }
  }
};

export default ProductoService;