// Este archivo ahora manejará los productos dinámicamente desde la API
import ProductoService from '../services/ProductoService';

let cachedProducts = [];
let lastFetch = null;
const CACHE_TIME = 5 * 60 * 1000; // 5 minutos

export const getAvailableProducts = async () => {
  // Si tenemos cache válido, retornarlo
  if (cachedProducts.length > 0 && lastFetch && (Date.now() - lastFetch < CACHE_TIME)) {
    return cachedProducts;
  }

  try {
    const result = await ProductoService.getProductosActivos();
    if (result.success) {
      // Transformar los datos de la API al formato esperado
      cachedProducts = result.data.map(producto => ({
        code: String(producto.id),
        description: producto.nombre,
        price: parseFloat(producto.precio_con_iva || producto.precio || 0),
        cantidad: parseInt(producto.cantidad || 0),
        stock: parseInt(producto.stock || 0),
        iva: parseInt(producto.iva || 0)
      }));
      lastFetch = Date.now();
      return cachedProducts;
    }
    return [];
  } catch (error) {
    console.error('Error al obtener productos:', error);
    return cachedProducts; // Retornar cache en caso de error
  }
};

// Función para refrescar el cache
export const refreshProducts = async () => {
  lastFetch = null;
  return await getAvailableProducts();
};

// Mantener compatibilidad con código existente
export const availableProducts = cachedProducts;