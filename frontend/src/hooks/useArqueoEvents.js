// hooks/useArqueoEvents.js
// Hook que extiende tu useServerEvents existente para manejar eventos de cierre de arqueo

import { useEffect } from 'react';
import { useServerEvents } from './useServerEvents';

/**
 * Hook personalizado para escuchar eventos de cierre de arqueo
 * Se integra con tu sistema SSE existente sin romper nada
 */
export const useArqueoEvents = () => {
  const { isConnected, addEventListener, addEventListeners } = useServerEvents();

  useEffect(() => {
    if (!isConnected) {
      console.log('⏳ Esperando conexión SSE para eventos de arqueo...');
      return;
    }

    console.log('✅ SSE conectado - Escuchando eventos de cierre de arqueo');

    // Escuchar el evento de cierre de arqueo
    const cleanup = addEventListener('cierre_arqueo', (data) => {
      console.log('🔴 CIERRE DE ARQUEO DETECTADO:', data);
      handleCierreArqueo(data);
    });

    // Cleanup al desmontar
    return cleanup;
  }, [isConnected, addEventListener]);

  /**
   * Manejador del evento de cierre de arqueo
   * Aquí se ejecuta la lógica cuando otro usuario cierra caja
   */
  const handleCierreArqueo = (data) => {
    const { arqueo_anterior, arqueo_nuevo, mensaje } = data;

    console.log(`📢 Arqueo cerrado: ${arqueo_anterior} → ${arqueo_nuevo}`);

    // ⚠️ CRÍTICO: Actualizar localStorage INMEDIATAMENTE
    localStorage.setItem('numero_arqueo', arqueo_nuevo);

    // Mostrar alerta al usuario
    const confirmar = window.confirm(
      `⚠️ CIERRE DE CAJA\n\n` +
      `${mensaje}\n\n` +
      `Arqueo anterior: ${arqueo_anterior}\n` +
      `Nuevo arqueo: ${arqueo_nuevo}\n\n` +
      `Tu sesión se cerrará automáticamente.\n\n` +
      `¿Continuar?`
    );

    if (!confirmar) {
      // Cerrar sesión inmediatamente
      cerrarSesion();
    } else {
      // Si cancela, igual cerrar después de 3 segundos
      console.log('⏰ Cerrando sesión en 3 segundos...');
      setTimeout(() => {
        cerrarSesion();
      }, 3000);
    }
  };

  /**
   * Función para cerrar sesión completamente
   */
  const cerrarSesion = () => {
    console.log('🚪 Cerrando sesión...');
    
    // Limpiar TODOS los datos de sesión
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('initialPage');
    // NO eliminar numero_arqueo porque ya lo actualizamos
    
    // Redirigir al login
    window.location.href = '/login';
  };

  return {
    isConnected,
    addEventListener,
    addEventListeners
  };
};

export default useArqueoEvents;