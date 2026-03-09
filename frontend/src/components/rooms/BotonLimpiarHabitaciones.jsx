import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import HabitacionesService from '../../services/HabitacionesService';
import { useModal } from '../common/ModalComponents'; // 👈 Importar el hook

const BotonLimpiarHabitaciones = ({ onActualizar }) => {
  const [cargando, setCargando] = useState(false);
  
  // 👇 Usar el hook de modales
  const { showConfirm, showAlert, ModalComponents } = useModal();

  const limpiarHabitacionesAtascadas = async () => {
    // 🔥 VALIDAR PRIMERO si hay habitaciones en limpieza
    setCargando(true);
    try {
      const result = await HabitacionesService.getAllEstados();
      
      if (!result.success || !result.data) {
        showAlert('Error', 'No se pudo obtener el estado de las habitaciones', 'error');
        setCargando(false);
        return;
      }

      const habitacionesEnLimpieza = result.data.filter(hab => hab.status === 'cleaning');
      
      // Si no hay habitaciones, mostrar mensaje y salir
      if (habitacionesEnLimpieza.length === 0) {
        showAlert('Sin Habitaciones', 'No hay habitaciones en limpieza', 'info');
        setCargando(false);
        return;
      }

      setCargando(false);

      // Si hay habitaciones, ENTONCES mostrar confirmación
      showConfirm(
        'Confirmar Acción',
        `¿Cambiar ${habitacionesEnLimpieza.length} habitación(es) en limpieza a disponible?`,
        async () => {
          setCargando(true);
          try {
            const promesas = habitacionesEnLimpieza.map(hab => 
              HabitacionesService.actualizarEstado(hab.id || hab.nombre, 'available')
            );
            
            await Promise.all(promesas);
            
            showAlert(
              'Actualización Exitosa',
              `${habitacionesEnLimpieza.length} habitación(es) actualizada(s) exitosamente`,
              'success'
            );
            
            if (onActualizar) {
              await onActualizar();
            }
          } catch (error) {
            console.error('Error al limpiar habitaciones:', error);
            showAlert('Error', 'Error al actualizar habitaciones: ' + error.message, 'error');
          } finally {
            setCargando(false);
          }
        },
        'warning'
      );
    } catch (error) {
      console.error('Error al obtener habitaciones:', error);
      showAlert('Error', 'Error al obtener habitaciones: ' + error.message, 'error');
      setCargando(false);
    }
  };

  return (
    <>
      <button
        onClick={limpiarHabitacionesAtascadas}
        disabled={cargando}
        className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold shadow-lg transition-all"
        title="Liberar habitaciones atascadas en limpieza"
      >
        <RefreshCw className={`w-5 h-5 ${cargando ? 'animate-spin' : ''}`} />
        {cargando ? 'Limpiando...' : 'Liberar Limpiezas'}
      </button>

      {/* 👇 Componentes de modales */}
      <ModalComponents />
    </>
  );
};

export default BotonLimpiarHabitaciones;