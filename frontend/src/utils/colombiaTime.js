/**
 * 🌍 Utilidad para obtener hora de Colombia (UTC-5) 
 * SIN dependencias externas, SIN axios, SIN requests al servidor
 * 
 * Ventajas:
 * - No hace requests HTTP
 * - No necesita backend
 * - Funciona offline
 * - Más rápido y eficiente
 * - Todos los navegadores soportan UTC
 */

/**
 * Obtiene la hora actual de Colombia (UTC-5) en formato HH:MM:SS
 * @returns {string} Hora en formato "HH:MM:SS"
 */
export const getColombiaTime = () => {
  // Crear fecha UTC actual
  const now = new Date();
  
  // Colombia está en UTC-5 (sin horario de verano)
  const colombiaOffset = -5 * 60; // -5 horas en minutos
  
  // Obtener offset del navegador en minutos
  const localOffset = now.getTimezoneOffset();
  
  // Calcular la diferencia total
  const totalOffset = localOffset + colombiaOffset;
  
  // Ajustar la hora
  const colombiaTime = new Date(now.getTime() + totalOffset * 60 * 1000);
  
  // Formatear como HH:MM:SS
  const hours = String(colombiaTime.getHours()).padStart(2, '0');
  const minutes = String(colombiaTime.getMinutes()).padStart(2, '0');
  const seconds = String(colombiaTime.getSeconds()).padStart(2, '0');
  
  return `${hours}:${minutes}:${seconds}`;
};

/**
 * Obtiene la fecha y hora completa de Colombia en formato ISO
 * @returns {string} Fecha en formato ISO "2025-02-02T14:30:45"
 */
export const getColombiaDateTime = () => {
  const now = new Date();
  const colombiaOffset = -5 * 60;
  const localOffset = now.getTimezoneOffset();
  const totalOffset = localOffset + colombiaOffset;
  const colombiaTime = new Date(now.getTime() + totalOffset * 60 * 1000);
  
  return colombiaTime.toISOString().slice(0, 19);
};

/**
 * Obtiene solo la fecha de Colombia en formato YYYY-MM-DD
 * @returns {string} Fecha en formato "2025-02-02"
 */
export const getColombiaDate = () => {
  const dateTime = getColombiaDateTime();
  return dateTime.split('T')[0];
};

/**
 * Calcula la duración en minutos entre dos horas (formato HH:MM:SS)
 * Maneja correctamente el cambio de día (amanecidas)
 * @param {string} entryTime - Hora de entrada "HH:MM:SS"
 * @param {string} exitTime - Hora de salida "HH:MM:SS"
 * @returns {number} Duración en minutos
 */
export const calculateDuration = (entryTime, exitTime) => {
  if (!entryTime || !exitTime) return 0;

  const [entryHours, entryMinutes] = entryTime.split(':').map(Number);
  const [exitHours, exitMinutes] = exitTime.split(':').map(Number);

  const entryTotalMinutes = entryHours * 60 + entryMinutes;
  const exitTotalMinutes = exitHours * 60 + exitMinutes;

  let durationMinutes = exitTotalMinutes - entryTotalMinutes;

  // Si la duración es negativa, significa que pasó a otro día (amanecida)
  if (durationMinutes < 0) {
    durationMinutes += 24 * 60; // Agregar 24 horas en minutos
  }

  return durationMinutes;
};

/**
 * Formatea minutos a formato legible "Xh Ym"
 * @param {number} minutes - Minutos totales
 * @returns {string} Formato "2h 30m" o "45m"
 */
export const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) {
    return `${mins}m`;
  }
  return `${hours}h ${mins}m`;
};

/**
 * Crea un intervalo que actualiza la hora cada segundo
 * @param {Function} callback - Función que recibe la hora actualizada
 * @param {number} intervalMs - Intervalo en milisegundos (default: 1000ms)
 * @returns {Function} Función para detener el intervalo
 */
export const startTimeInterval = (callback, intervalMs = 1000) => {
  // Ejecutar inmediatamente la primera vez
  callback(getColombiaTime());
  
  // Crear intervalo
  const interval = setInterval(() => {
    callback(getColombiaTime());
  }, intervalMs);
  
  // Retornar función para detener
  return () => clearInterval(interval);
};

// Exportar por defecto todas las utilidades
export default {
  getColombiaTime,
  getColombiaDateTime,
  getColombiaDate,
  calculateDuration,
  formatDuration,
  startTimeInterval
};