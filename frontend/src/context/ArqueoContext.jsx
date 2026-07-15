import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import ArqueoService from '../services/ArqueoService';
import { useServerEvents } from '../hooks/useServerEvents';

const ArqueoContext = createContext(null);

/**
 * 🆕 Mantiene el número de arqueo activo en memoria (estado de React), en vez de
 * leer/validar localStorage contra el backend cada vez que se lista o se guarda algo.
 *
 * - Al montar la app, se sincroniza UNA vez contra el backend (fuente de verdad).
 * - Cuando alguien cierra el arqueo, el backend emite el evento SSE "cierre_arqueo"
 *   (ver ArqueoCierreService.notificar_cierre_sync) y este contexto se actualiza
 *   solo, en tiempo real, para todos los usuarios conectados.
 * - Los componentes ya NO necesitan volver a preguntarle al backend "¿sigue siendo
 *   este el arqueo activo?" en cada acción: simplemente leen `arqueoActivo` de acá.
 */
export const ArqueoProvider = ({ children }) => {
  const [arqueoActivo, setArqueoActivo] = useState(() => parseInt(localStorage.getItem('numero_arqueo')) || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { addEventListener } = useServerEvents();

  const refrescarArqueo = useCallback(async () => {
    setLoading(true);
    const res = await ArqueoService.getArqueoActivo();
    if (res.success) {
      const numero = res.data.numero_arqueo;
      setArqueoActivo(numero);
      localStorage.setItem('numero_arqueo', numero);
      setError(null);
      setLoading(false);
      return numero;
    } else {
      setError(res.error || 'No se pudo obtener el arqueo activo');
      setLoading(false);
      return null;
    }
  }, []);

  // Sincronización inicial (una sola vez al cargar la app)
  useEffect(() => {
    refrescarArqueo();
  }, [refrescarArqueo]);

  // 🆕 Auto-actualización en tiempo real cuando alguien cierra el arqueo
  useEffect(() => {
    const cleanup = addEventListener('cierre_arqueo', (data) => {
      console.log('📦 Arqueo cerrado, actualizando contexto:', data);
      if (data?.arqueo_nuevo) {
        setArqueoActivo(data.arqueo_nuevo);
        localStorage.setItem('numero_arqueo', data.arqueo_nuevo);
      } else {
        // Si el evento no trae el nuevo número, se refresca contra el backend
        refrescarArqueo();
      }
    });
    return cleanup;
  }, [addEventListener, refrescarArqueo]);

  return (
    <ArqueoContext.Provider value={{ arqueoActivo, loading, error, refrescarArqueo }}>
      {children}
    </ArqueoContext.Provider>
  );
};

export const useArqueo = () => {
  const ctx = useContext(ArqueoContext);
  if (!ctx) {
    throw new Error('useArqueo debe usarse dentro de un <ArqueoProvider>');
  }
  return ctx;
};
