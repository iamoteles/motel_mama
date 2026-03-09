import { useEffect, useRef } from 'react';
import AuthService from '../services/AuthService';

const useTokenRefresh = (isLoggedIn) => {
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!isLoggedIn) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      return;
    }

    // Refrescar token cada 6 minutos (360000 ms)
    // Ajusta este tiempo según la duración de tu access_token
    const REFRESH_INTERVAL = 6 * 60 * 1000; // 6 minutos

    intervalRef.current = setInterval(async () => {
      const result = await AuthService.refreshToken();
      
      if (result.success) {
        console.log('Token refrescado exitosamente');
      } else {
        console.error('Error al refrescar token:', result.error);
      }
    }, REFRESH_INTERVAL);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isLoggedIn]);
};

export default useTokenRefresh;