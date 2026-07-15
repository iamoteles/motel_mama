// hooks/useServerEvents.js
// Hook personalizado para conectarse a Server-Sent Events de FastAPI
// VERSIÓN SIMPLE - Sin variables de entorno

import { useEffect, useRef, useState } from 'react';

// 🔧 CONFIGURA AQUÍ LA URL DE TU BACKEND
const SSE_URL = 'http://localhost:8000/sse/events';
//const SSE_URL = 'http://69.62.66.165:8000/sse/events';
// Para producción, cambia a: 'https://tu-api.com/sse/events'

// 🆕 EventSource no permite mandar headers custom (Authorization), así que el
// token viaja como query param. AJUSTA ESTA FUNCIÓN si tu app guarda el token
// bajo otra llave de localStorage (revisa tu services/api.js para confirmar).
const getStoredToken = () => {
  return (
    localStorage.getItem('access_token') ||
    localStorage.getItem('token') ||
    null
  );
};

export const useServerEvents = () => {
  const eventSourceRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const [clientId, setClientId] = useState(null);

  useEffect(() => {
    const token = getStoredToken();
    const sseUrl = token ? `${SSE_URL}?token=${encodeURIComponent(token)}` : SSE_URL;
    console.log('🔌 Intentando conectar a SSE:', SSE_URL, token ? '(con token)' : '(sin token)');

    // Crear conexión SSE
    const eventSource = new EventSource(sseUrl);
    eventSourceRef.current = eventSource;

    // Evento de conexión exitosa
    eventSource.addEventListener('connected', (e) => {
      try {
        const data = JSON.parse(e.data);
        console.log('✅ Conectado al servidor SSE:', data);
        setClientId(data.clientId);
        setIsConnected(true);
        setError(null);
      } catch (err) {
        console.error('Error parseando evento connected:', err);
      }
    });

    // Evento de ping (keep-alive)
    eventSource.addEventListener('ping', (e) => {
      try {
        const data = JSON.parse(e.data);
        console.log('💓 Ping recibido:', data.timestamp);
      } catch (err) {
        console.error('Error parseando ping:', err);
      }
    });

    // Evento genérico de mensaje (por si el servidor envía sin tipo)
    eventSource.onmessage = (e) => {
      console.log('📨 Mensaje genérico recibido:', e.data);
    };

    // Evento de conexión abierta
    eventSource.onopen = () => {
      console.log('🔓 Conexión SSE abierta');
      setIsConnected(true);
      setError(null);
    };

    // Manejar errores y desconexiones
    eventSource.onerror = (err) => {
      console.error('❌ Error en SSE:', err);
      
      // EventSource intenta reconectar automáticamente
      // Solo marcamos como desconectado
      setIsConnected(false);
      
      // Si el error es permanente
      if (eventSource.readyState === EventSource.CLOSED) {
        setError('Conexión cerrada permanentemente');
        console.error('🔒 Conexión SSE cerrada');
      } else {
        setError('Error de conexión - Reconectando...');
        console.log('🔄 SSE intentará reconectar automáticamente');
      }
    };

    // Limpiar al desmontar
    return () => {
      console.log('🔌 Cerrando conexión SSE');
      eventSource.close();
    };
  }, []);

  /**
   * Función para escuchar eventos específicos
   * @param {string} eventName - Nombre del evento (ej: 'room:occupied')
   * @param {function} callback - Función a ejecutar cuando se recibe el evento
   * @returns {function} Función de limpieza para remover el listener
   */
  const addEventListener = (eventName, callback) => {
    if (!eventSourceRef.current) {
      console.warn('⚠️ EventSource no está inicializado');
      return () => {};
    }

    const handler = (e) => {
      try {
        const data = JSON.parse(e.data);
        console.log(`📥 Evento recibido [${eventName}]:`, data);
        callback(data);
      } catch (err) {
        console.error(`Error parseando evento ${eventName}:`, err);
      }
    };
    
    eventSourceRef.current.addEventListener(eventName, handler);
    
    // Retornar función de limpieza
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.removeEventListener(eventName, handler);
      }
    };
  };

  /**
   * Función de utilidad para registrar múltiples listeners a la vez
   * @param {Object} listeners - Objeto con pares eventName: callback
   * @returns {function} Función de limpieza para todos los listeners
   */
  const addEventListeners = (listeners) => {
    const cleanupFunctions = Object.entries(listeners).map(([eventName, callback]) => {
      return addEventListener(eventName, callback);
    });

    // Retornar función que limpia todos los listeners
    return () => {
      cleanupFunctions.forEach(cleanup => cleanup());
    };
  };

  return {
    isConnected,
    error,
    clientId,
    addEventListener,
    addEventListeners,
    // Referencia al EventSource por si se necesita acceso directo
    eventSource: eventSourceRef.current
  };
};

export default useServerEvents;