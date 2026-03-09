import React, { useEffect, useState } from 'react';
import { useHabitaciones } from '../../hooks/useHabitaciones';
import { useServerEvents } from '../../hooks/useServerEvents';
import RoomCard from './RoomCard';
import BotonLimpiarHabitaciones from './BotonLimpiarHabitaciones';
import { useAppContext } from '../../context/AppContext';
import { useModal } from '../common/ModalComponents';
import HabitacionesService from '../../services/HabitacionesService';
import { getUserData } from '../../utils/getUserData';
import { usePermisos } from '../../hooks/usePermisos';

const RoomsGrid = () => {
  const permisos = usePermisos('habitaciones');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');

  const { habitaciones, loading, ocuparHabitacion, recargarHabitaciones } = useHabitaciones();
  const { setSelectedRoom, setShowRoomModal } = useAppContext();
  const { showAlert, ModalComponents } = useModal();
  
  // 🆕 Conectar a Server-Sent Events
  const { isConnected, error, addEventListener } = useServerEvents();

  // Estado para mostrar notificación de conexión
  const [showConnectionStatus, setShowConnectionStatus] = useState(false);
  
  // 🆕 Estado de bloqueos
  const [lockedRooms, setLockedRooms] = useState({});

  useEffect(() => {
    if (isConnected) {
      setShowConnectionStatus(true);
      setTimeout(() => setShowConnectionStatus(false), 3000);
    }
  }, [isConnected]);

  // 🆕 Escuchar eventos de bloqueo/desbloqueo
  useEffect(() => {
    if (!isConnected) return;

    // Habitación bloqueada
    const cleanupLocked = addEventListener('room:locked', (data) => {
      console.log('🔒 Habitación bloqueada:', data);
      
      setLockedRooms(prev => ({
        ...prev,
        [data.roomId]: {
          locked_by: data.locked_by,
          locked_at: data.locked_at
        }
      }));
      
      const currentUser = getUserData();
      
      // Solo mostrar alerta si NO soy yo quien bloqueó
      /*if (currentUser && data.locked_by !== currentUser.email) {
        showAlert(
          'Habitación en Uso',
          `${data.locked_by} está facturando la habitación ${data.roomId}`,
          'info'
        );
      }*/
    });

    // Habitación desbloqueada
    const cleanupUnlocked = addEventListener('room:unlocked', (data) => {
      console.log('🔓 Habitación desbloqueada:', data);
      
      setLockedRooms(prev => {
        const newLocks = { ...prev };
        delete newLocks[data.roomId];
        return newLocks;
      });
    });

    // Habitación ocupada
    const cleanupOccupied = addEventListener('room:occupied', (data) => {
      console.log('🔴 Habitación ocupada:', data);
      recargarHabitaciones();
      
      showAlert(
        'Habitación Ocupada',
        `Habitación ${data.roomId} fue ocupada`,
        'info'
      );
    });

    // Habitación liberada
    const cleanupReleased = addEventListener('room:released', (data) => {
      console.log('🟢 Habitación liberada:', data);
      recargarHabitaciones();
    });

    // Habitación en limpieza
    const cleanupCleaning = addEventListener('room:cleaning', (data) => {
      console.log('🟡 Habitación en limpieza:', data);
      recargarHabitaciones();
    });

    // Nueva venta
    const cleanupSale = addEventListener('sale:created', (data) => {
      console.log('💰 Nueva venta:', data);
    });

    return () => {
      cleanupLocked();
      cleanupUnlocked();
      cleanupOccupied();
      cleanupReleased();
      cleanupCleaning();
      cleanupSale();
    };
  }, [isConnected, addEventListener, recargarHabitaciones, showAlert]);

  useEffect(() => {
    const handleRecargar = () => {
      recargarHabitaciones();
    };
    
    window.addEventListener('recargarHabitaciones', handleRecargar);
    return () => window.removeEventListener('recargarHabitaciones', handleRecargar);
  }, [recargarHabitaciones]);

  // 🆕 MANEJAR CLICK CON VERIFICACIÓN DE BLOQUEO
  const handleRoomClick = async (room) => {
    // 🆕 OBTENER USUARIO ACTUAL
    const currentUser = getUserData();
    
    if (!currentUser) {
      showAlert(
        'Error',
        'No se pudo obtener información del usuario. Por favor, vuelve a iniciar sesión.',
        'error'
      );
      console.error('❌ getUserData() retornó null. localStorage user_data:', localStorage.getItem('user_data'));
      return;
    }

    console.log('✅ Usuario actual:', currentUser);

    if (room.status === 'available') {
      try {
        // 🆕 Usar servicio directamente
        const result = await HabitacionesService.ocuparHabitacion(room.id, currentUser.id);
        
        if (result.success) {
          console.log('✅ Habitación ocupada');
          await recargarHabitaciones();  // Refrescar lista
        } else {
          showAlert('Error', result.error, 'error');
        }
      } catch (error) {
        console.error('Error al ocupar habitación:', error);
        showAlert('Error', error.message, 'error');
      }
    } else if (room.status === 'occupied') {
      // 🆕 VERIFICAR SI ESTÁ BLOQUEADA POR OTRO USUARIO
      const lockInfo = lockedRooms[room.id];
      
      if (lockInfo && lockInfo.locked_by !== currentUser.email) {
        showAlert(
          'Habitación en Facturación',
          `${lockInfo.locked_by} está facturando esta habitación en este momento.\n\nPor favor espera a que termine.`,
          'warning'
        );
        return;
      }
      
      // 🆕 INTENTAR BLOQUEAR ANTES DE ABRIR MODAL
      try {
        await HabitacionesService.bloquearHabitacion(room.id, currentUser.email);
        
        // Si se bloqueó exitosamente, abrir modal
        setSelectedRoom(room);
        setShowRoomModal(true);
        
      } catch (error) {
        console.error('Error bloqueando habitación:', error);
        showAlert(
          'Habitación en Uso',
          error.message || 'No se puede abrir la habitación en este momento',
          'warning'
        );
      }
    }
  };

  if (loading && habitaciones.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-gray-500">Cargando habitaciones...</p>
      </div>
    );
  }

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver las gestiones de las habitaciones.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="h-full flex flex-col">
        <div className="mb-3 sm:mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800 flex items-center gap-2">
              Estado de Habitaciones
              
              {isConnected ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  En vivo
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-yellow-700 bg-yellow-100 rounded-full">
                  <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
                  Reconectando...
                </span>
              )}
            </h2>
            <p className="text-sm sm:text-base text-gray-600">
              {isConnected ? 'Actualizaciones en tiempo real' : 'Esperando conexión...'}
            </p>
            
            {error && (
              <p className="text-xs text-red-600 mt-1">
                {error}
              </p>
            )}
          </div>
          {puedeEditar && (
            <BotonLimpiarHabitaciones onActualizar={recargarHabitaciones} />
          )}
          </div>

        {showConnectionStatus && isConnected && (
          <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg animate-fade-in">
            <p className="text-sm text-green-800 font-medium">
              ✅ Conectado al servidor - Las actualizaciones se sincronizarán automáticamente
            </p>
          </div>
        )}

        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 content-start overflow-y-auto">
          {puedeEditar && habitaciones.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              onClick={() => handleRoomClick(room)}
              lockedBy={lockedRooms[room.id]?.locked_by}
            />
          ))}
        </div>
      </div>

      <ModalComponents />
    </>
  );
};

export default RoomsGrid;