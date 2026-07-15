import React, { useState, useEffect } from 'react';
import { Settings, Save, RefreshCw, Clock, Moon, Database, CheckCircle, AlertTriangle, Shield } from 'lucide-react';
import ConfigurationService from '../services/ConfigurationService';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { usePermisos } from '../hooks/usePermisos';
import { useArqueo } from '../context/ArqueoContext';

const Configuration = () => {
  const permisos = usePermisos('limpiar-hab');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');
  const { arqueoActivo, loading: loadingArqueo, error: errorArqueo, refrescarArqueo } = useArqueo(); // 🆕
  const [actualizandoArqueo, setActualizandoArqueo] = useState(false); // 🆕

  const handleActualizarArqueo = async () => { // 🆕
    setActualizandoArqueo(true);
    await refrescarArqueo();
    setActualizandoArqueo(false);
  };

  const [config, setConfig] = useState({
    cleanupTimeMinutes: 8,
    amanecidaPrice: 50000
  });

  const [isSaving, setSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [restoreConfirm, setRestoreConfirm] = useState({
      isOpen: false,
    });

  // Cargar configuración al iniciar
  useEffect(() => {
    loadConfiguration();
  }, []);

  const loadConfiguration = async () => {
  setIsLoading(true);
  try {
    const keys = ['cleanupTimeMinutes', 'amanecidaPrice'];
    const newConfig = {};

    for (const key of keys) {
      const result = await ConfigurationService.getConfigurationValue(key);
      if (result.success) {
        const rawValue = result.data?.valor;
        newConfig[key] = key === 'cleanupTimeMinutes' ? parseInt(rawValue) : parseFloat(rawValue);
      } else {
        throw new Error(`Fallo al cargar ${key}`);
      }
    }

    setConfig(newConfig);
  } catch (error) {
    console.error('Error al cargar configuración:', error);

    // Fallback a localStorage
    const savedConfig = localStorage.getItem('hotelConfig');
    if (savedConfig) {
      setConfig(JSON.parse(savedConfig));
    }
  } finally {
    setIsLoading(false);
  }
};

  const handleSave = async () => {
  setSaving(true);
  setMessage({ type: '', text: '' });

  try {
    const updates = [
      { clave: 'cleanupTimeMinutes', valor: config.cleanupTimeMinutes },
      { clave: 'amanecidaPrice', valor: config.amanecidaPrice }
    ];

    for (const { clave, valor } of updates) {
      const result = await ConfigurationService.updateConfigurationValue(clave, valor);
      if (!result.success) {
        setMessage({ type: 'error', text: result.error });
        setSaving(false);
        return;
      }
    }

    // Guardar en localStorage como respaldo
    localStorage.setItem('hotelConfig', JSON.stringify(config));

    setMessage({ type: 'success', text: 'Configuración guardada exitosamente' });

    setTimeout(() => {
      window.location.reload();
    }, 1500);
  } catch (error) {
    setMessage({ type: 'error', text: 'Error al guardar configuración' });
    console.error('Error:', error);
  } finally {
    setSaving(false);
  }
};

  /*const handleReset = () => {
    if (window.confirm('¿Está seguro de restaurar los valores por defecto?')) {
      setConfig({
        cleanupTimeMinutes: 8,
        amanecidaPrice: 50000
      });
      setMessage({ 
        type: 'info', 
        text: 'Valores restaurados. No olvide guardar los cambios.' 
      });
    }
  };*/

  const handleReset = () => {
    setRestoreConfirm({
      isOpen: true,
    });
  };

  const confirmRestore = async () => {
    setRestoreConfirm({ isOpen: false });

    setConfig({
      cleanupTimeMinutes: 8,
      amanecidaPrice: 50000
    });
    setMessage({ 
      type: 'info', 
      text: 'Valores restaurados. No olvide guardar los cambios.' 
    });
  };

  const handleChange = (field, value) => {
    setConfig(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full p-8">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Cargando configuración...</p>
        </div>
      </div>
    );
  }

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver configuración de habitaciones.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <Settings className="w-8 h-8 text-blue-600" />
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Configuración</h1>
          </div>
          <p className="text-gray-600">Ajuste los parámetros del sistema</p>
        </div>

        {/* Mensajes */}
        {message.text && (
          <div className={`mb-6 p-4 rounded-lg ${
            message.type === 'success' ? 'bg-green-50 border border-green-200 text-green-800' :
            message.type === 'error' ? 'bg-red-50 border border-red-200 text-red-800' :
            'bg-blue-50 border border-blue-200 text-blue-800'
          }`}>
            <p className="font-semibold">{message.text}</p>
          </div>
        )}

        {/* Configuraciones */}
        <div className="space-y-6">
          {/* 🆕 Arqueo Activo */}
          <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-lg ${arqueoActivo ? 'bg-green-100' : 'bg-red-100'}`}>
                <Database className={`w-6 h-6 ${arqueoActivo ? 'text-green-600' : 'text-red-600'}`} />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-gray-800 mb-2">
                  Arqueo Activo
                </h2>
                <p className="text-sm text-gray-600 mb-4">
                  Número de arqueo con el que se están registrando ventas, reservas y gastos en este momento.
                </p>

                {loadingArqueo ? (
                  <div className="flex items-center gap-2 text-gray-500 text-sm">
                    <RefreshCw className="w-4 h-4 animate-spin" /> Consultando arqueo activo...
                  </div>
                ) : arqueoActivo ? (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center justify-between gap-3 flex-wrap">
                    <p className="text-sm text-green-800 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      <strong>Arqueo activo:</strong> #{arqueoActivo}
                    </p>
                    <button
                      onClick={handleActualizarArqueo}
                      disabled={actualizandoArqueo}
                      className="flex items-center gap-2 px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 text-sm font-semibold"
                    >
                      <RefreshCw className={`w-4 h-4 ${actualizandoArqueo ? 'animate-spin' : ''}`} />
                      Actualizar
                    </button>
                  </div>
                ) : (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center justify-between gap-3 flex-wrap">
                    <p className="text-sm text-red-800 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      No hay un número de arqueo cargado{errorArqueo ? `: ${errorArqueo}` : '.'}
                    </p>
                    <button
                      onClick={handleActualizarArqueo}
                      disabled={actualizandoArqueo}
                      className="flex items-center gap-2 px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 text-sm font-semibold"
                    >
                      <RefreshCw className={`w-4 h-4 ${actualizandoArqueo ? 'animate-spin' : ''}`} />
                      Buscar arqueo en la base de datos
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tiempo de Limpieza */}
          <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Clock className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-gray-800 mb-2">
                  Tiempo de Limpieza
                </h2>
                <p className="text-sm text-gray-600 mb-4">
                  Tiempo en minutos que tarda una habitación en pasar de "Limpieza" a "Disponible" después de facturar.
                </p>
                
                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-gray-700">
                    Minutos de limpieza
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min="1"
                      max="60"
                      value={config.cleanupTimeMinutes}
                      onChange={(e) => handleChange('cleanupTimeMinutes', parseInt(e.target.value) || 1)}
                      className="w-32 px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none font-semibold text-lg"
                    />
                    <span className="text-gray-600">minutos</span>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-xs text-blue-800">
                      <strong>Valor actual:</strong> {config.cleanupTimeMinutes} minutos
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      Después de facturar, la habitación permanecerá en estado "Limpieza" durante este tiempo.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Precio de Amanecida */}
          <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <Moon className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-gray-800 mb-2">
                  Precio Amanecida
                </h2>
                <p className="text-sm text-gray-600 mb-4">
                  Precio base por defecto para el servicio de amanecida (tarifa fija sin considerar tiempo).
                </p>
                
                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-gray-700">
                    Precio por defecto
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="relative flex-1 max-w-xs">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 font-semibold text-lg">
                        $
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={config.amanecidaPrice}
                        onChange={(e) => handleChange('amanecidaPrice', parseFloat(e.target.value) || 0)}
                        className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-yellow-500 focus:outline-none font-semibold text-lg"
                      />
                    </div>
                    <span className="text-gray-600">pesos</span>
                  </div>
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <p className="text-xs text-yellow-800">
                      <strong>Valor actual:</strong>
                    </p>
                    <p className="text-xs text-yellow-600 mt-1">
                      Este precio se puede modificar individualmente en cada habitación al momento de facturar.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mt-6">
          <div className="flex flex-col sm:flex-row gap-3">
            {puedeEditar && (
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold transition-colors"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Guardar Cambios
                  </>
                )}
              </button>
            )}
            {puedeEditar && (
              <button
                onClick={handleReset}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-semibold transition-colors"
              >
                <RefreshCw className="w-5 h-5" />
                Restaurar Valores por Defecto
              </button>
            )}
          </div>
        </div>

        {puedeEditar && (
        <ConfirmDialog
          isOpen={restoreConfirm.isOpen}
          type="info"
          message={`¿Está seguro de restaurar los valores por defecto?`}          
          confirmText="Aceptar"
          cancelText="Cancelar"
          onConfirm={confirmRestore}
          onCancel={() => setRestoreConfirm({ isOpen: false })}
        />
      )}

        {/* Información adicional */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
          <h3 className="font-semibold text-blue-900 mb-2">📋 Notas importantes:</h3>
          <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
            <li>Los cambios se aplicarán inmediatamente después de guardar</li>
            <li>El tiempo de limpieza afecta el ciclo de todas las habitaciones</li>
            <li>El precio de amanecida es solo un valor por defecto y puede modificarse por habitación</li>
            <li>Se recomienda no establecer tiempos de limpieza menores a 5 minutos</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Configuration;