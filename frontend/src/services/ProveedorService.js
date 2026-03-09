import { apiRequest } from './api';

const ProveedorService = {
  // Listar proveedores con paginación
  getProveedores: async (skip = 0, limit = 100) => {
    try {
      const response = await apiRequest(`/proveedores?skip=${skip}&limit=${limit}`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Error al obtener proveedores'
      };
    }
  },

  //Llena el select de los proveedores activos
  getProveedoresActivos: async () => {
    try {
      const response = await apiRequest(`/proveedores/activos`, {
        method: 'GET'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Error al obtener proveedores'
      };
    }
  },

  // Crear proveedor
  createProveedor: async (proveedorData) => {
    try {
      const response = await apiRequest('/proveedores', {
        method: 'POST',
        body: JSON.stringify(proveedorData)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Error al crear proveedor'
      };
    }
  },

  // Actualizar proveedor
  updateProveedor: async (id, proveedorData) => {
    try {
      // Asegurar que los datos sean del tipo correcto
      const dataToSend = {
        nit: String(proveedorData.nit),
        nombre: String(proveedorData.nombre),
        direccion: String(proveedorData.direccion),
        telefono: String(proveedorData.telefono),
        activo: parseInt(proveedorData.activo)
      };

      const response = await apiRequest(`/proveedores/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dataToSend)
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Error al actualizar proveedor'
      };
    }
  },

  // Eliminar proveedor
  deleteProveedor: async (id) => {
    try {
      const response = await apiRequest(`/proveedores/${id}`, {
        method: 'DELETE'
      });
      return {
        success: true,
        data: response
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Error al eliminar proveedor'
      };
    }
  }
};

export default ProveedorService;