import { apiRequest } from './api';

const AlimentarProductosService = {
  // Obtener número de arqueo del localStorage
  getNumeroArqueo: () => {
    const numeroArqueo = localStorage.getItem('numero_arqueo');
    return numeroArqueo ? parseInt(numeroArqueo) : null;
  },

  // Listar productos alimentados por arqueo
  getProductosPorArqueo: async (numeroArqueo) => {
    try {
      const response = await apiRequest(`/alimentar-productos/arqueo/${numeroArqueo}`, {
        method: 'GET'
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al obtener productos alimentados:', error);
      return { success: false, error: error.message };
    }
  },

  // Crear registro de producto alimentado
  createAlimentacion: async (alimentacionData) => {
    try {
      const response = await apiRequest('/alimentar-productos', {
        method: 'POST',
        body: JSON.stringify(alimentacionData)
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al crear alimentación:', error);
      return { success: false, error: error.message };
    }
  },

  // Reducir stock de un producto
  reducirStock: async (productoId, cantidad) => {
    try {
      const response = await apiRequest(`/productos/${productoId}/stock/reducir?cantidad=${cantidad}`, {
        method: 'PATCH'
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al reducir stock:', error);
      return { success: false, error: error.message };
    }
  },

  // Agregar cantidad a un producto
  agregarCantidad: async (productoId, cantidad) => {
    try {
      const response = await apiRequest(`/productos/${productoId}/cantidad/agregar?cantidad=${cantidad}`, {
        method: 'PATCH'
      });
      return { success: true, data: response };
    } catch (error) {
      console.error('Error al agregar cantidad:', error);
      return { success: false, error: error.message };
    }
  }
};

export default AlimentarProductosService;