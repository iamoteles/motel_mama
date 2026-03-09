// ==================== src/context/ConfigContext.jsx ====================
import React, { createContext, useState, useContext, useEffect } from 'react';

const ConfigContext = createContext();

export const useConfig = () => {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error('useConfig debe usarse dentro de ConfigProvider');
  }
  return context;
};

export const ConfigProvider = ({ children }) => {
  const [config, setConfig] = useState(() => {
    // Intentar cargar desde localStorage al iniciar
    const savedConfig = localStorage.getItem('hotelConfig');
    if (savedConfig) {
      try {
        return JSON.parse(savedConfig);
      } catch (error) {
        console.error('Error al parsear configuración guardada:', error);
      }
    }
    // Valores por defecto
    return {
      cleanupTimeMinutes: 8,
      amanecidaPrice: 50000
    };
  });

  const [loading, setLoading] = useState(false);

  // Sincronizar con localStorage cuando cambie config
  useEffect(() => {
    localStorage.setItem('hotelConfig', JSON.stringify(config));
  }, [config]);

  const updateConfig = (newConfig) => {
    setConfig(newConfig);
    localStorage.setItem('hotelConfig', JSON.stringify(newConfig));
    return { success: true };
  };

  const reloadConfig = () => {
    const savedConfig = localStorage.getItem('hotelConfig');
    if (savedConfig) {
      try {
        setConfig(JSON.parse(savedConfig));
      } catch (error) {
        console.error('Error al recargar configuración:', error);
      }
    }
  };

  const value = {
    config,
    loading,
    updateConfig,
    reloadConfig
  };

  return (
    <ConfigContext.Provider value={value}>
      {children}
    </ConfigContext.Provider>
  );
};