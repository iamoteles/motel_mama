import React, { useEffect, useState } from 'react';
import { useHabitaciones } from '../../hooks/useHabitaciones';
import { useServerEvents } from '../../hooks/useServerEvents';
import RoomCard from './RoomCard';
import BotonLimpiarHabitaciones from './BotonLimpiarHabitaciones';
import { useAppContext } from '../../context/AppContext';
import { useModal } from '../common/ModalComponents';
import HabitacionesService from '../../services/HabitacionesService';
import ReservaService from '../../services/ReservaService';
import { getUserData } from '../../utils/getUserData';
import { usePermisos } from '../../hooks/usePermisos';
import { CalendarCheck, X, Shield } from 'lucide-react';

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
  const [reservationPrompt, setReservationPrompt] = useState({
    isOpen: false,
    room: null,
    user: null,
    reservas: []
  });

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

  const formatReservaFecha = (iso) => {
    if (!iso) return '--';
    return new Date(iso).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
  };

  const formatReservaMinutos = (minutos) => {
    const total = parseInt(minutos, 10) || 0;
    if (total < 60) return `${total} min`;
    const horas = Math.floor(total / 60);
    const resto = total % 60;
    return resto ? `${horas}h ${resto}min` : `${horas}h`;
  };

  const ingresarHabitacion = async (room, currentUser, opciones = {}) => {
    const result = await HabitacionesService.ocuparHabitacionConReserva(room.id, currentUser.id, opciones);
    if (result.success) {
      setReservationPrompt({ isOpen: false, room: null, user: null, reservas: [] });
      await recargarHabitaciones();
      return;
    }
    showAlert('Error', result.error, 'error');
  };

  const abrirReservasProximas = async (room, currentUser, reservasIniciales = []) => {
    let reservas = reservasIniciales;
    if (!reservas.length && room.tipo?.id) {
      const reservasResult = await ReservaService.getReservasProximasPorTipo(room.tipo.id);
      if (reservasResult.success) reservas = reservasResult.data;
    }

    if (reservas.length === 1) {
      await ingresarHabitacion(room, currentUser, { reservaId: reservas[0].id });
      return;
    }

    setReservationPrompt({
      isOpen: true,
      room,
      user: currentUser,
      reservas
    });
  };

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
        // 🆕 Intentar ocupar; el backend avisa si hay reservas próximas de este tipo
        const result = await HabitacionesService.ocuparHabitacionConReserva(room.id, currentUser.id);

        if (result.success) {
          console.log('✅ Habitación ocupada');
          await recargarHabitaciones();
          return;
        }

        // Si el backend devolvió reservas en conflicto, abrir el modal de selección
        if (result.reservas && result.reservas.length > 0) {
          setReservationPrompt({
            isOpen: true,
            room,
            user: currentUser,
            reservas: result.reservas
          });
          return;
        }

        // Cualquier otro error real, no relacionado a reservas
        showAlert('Error', result.error, 'error');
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
              onDoubleClick={() => handleRoomClick(room)}
              lockedBy={lockedRooms[room.id]?.locked_by}
              tieneReservaProxima={room.tiene_reserva_proxima}
            />
          ))}
        </div>
      </div>

      {/* 🆕 Modal de reservas próximas al ingresar una habitación disponible */}
      {reservationPrompt.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 flex items-center justify-between">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <CalendarCheck className="w-5 h-5" />
                Reservas próximas · Habitación {reservationPrompt.room?.id}
              </h3>
              <button
                onClick={() => setReservationPrompt({ isOpen: false, room: null, user: null, reservas: [] })}
                className="p-1.5 hover:bg-white/20 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-3 max-h-[50vh] overflow-y-auto">
              <p className="text-sm text-gray-600">
                Hay reservas de este tipo de habitación dentro de la próxima hora:
              </p>

              {reservationPrompt.reservas.map((reserva) => (
                <div
                  key={reserva.id}
                  className="border-2 border-gray-200 rounded-lg p-3 flex items-center justify-between gap-3 hover:border-blue-300 transition"
                >
                  <div>
                    <p className="font-semibold text-gray-800">
                      {reserva.nombre_cliente || 'Sin nombre'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatReservaFecha(reserva.fecha_entrada)} · {formatReservaMinutos(reserva.minutos)}
                    </p>
                    {reserva.telefono && (
                      <p className="text-xs text-gray-400">{reserva.telefono}</p>
                    )}
                  </div>
                  <button
                    onClick={() => ingresarHabitacion(reservationPrompt.room, reservationPrompt.user, { reservaId: reserva.id })}
                    className="px-3 py-1.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 whitespace-nowrap"
                  >
                    Ingresar esta
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-gray-100 p-4 flex flex-col sm:flex-row gap-2 sm:gap-3 justify-end">
              <button
                onClick={() => setReservationPrompt({ isOpen: false, room: null, user: null, reservas: [] })}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-semibold"
              >
                Cancelar
              </button>
              {reservationPrompt.reservas.length === 1 && (
                <button
                  onClick={() => ingresarHabitacion(reservationPrompt.room, reservationPrompt.user, { reservaId: reservationPrompt.reservas[0].id })}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold flex items-center justify-center gap-2"
                >
                  <CalendarCheck className="w-4 h-4" /> Ingresar reserva
                </button>
              )}
              <button
                onClick={() => ingresarHabitacion(reservationPrompt.room, reservationPrompt.user, { ignorarReserva: true })}
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-semibold"
              >
                No importa
              </button>
            </div>
          </div>
        </div>
      )}

      <ModalComponents />
    </>
  );
};

export default RoomsGrid;