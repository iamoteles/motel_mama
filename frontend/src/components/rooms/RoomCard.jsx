import React, { useState, useEffect } from 'react';
import { Clock, Moon, Brush, Lock, CalendarClock, CalendarCheck } from 'lucide-react';
import { getUserData } from '../../utils/getUserData';

const RoomCard = ({ room, onDoubleClick, lockedBy, tieneReservaProxima }) => {
  const [minutosTranscurridos, setMinutosTranscurridos] = useState(0);
  const [currentStatus, setCurrentStatus] = useState(room.status);

  useEffect(() => {
    setCurrentStatus(room.status);
  }, [room.status, room.id]);

  useEffect(() => {
    if (currentStatus === 'occupied' && room.entryTime) {
      const calcularMinutos = () => {
        const now = new Date();
        const [entryHours, entryMinutes, entrySeconds] = room.entryTime.split(':').map(Number);
        
        const entryTotalMinutes = entryHours * 60 + entryMinutes;
        const nowTotalMinutes = now.getHours() * 60 + now.getMinutes();
        
        let minutos = nowTotalMinutes - entryTotalMinutes;
        
        if (minutos < 0) {
          minutos += 24 * 60;
        }
        
        setMinutosTranscurridos(minutos);
      };

      calcularMinutos();
      const interval = setInterval(calcularMinutos, 60000);

      return () => clearInterval(interval);
    }
  }, [currentStatus, room.entryTime]);

  const getStatusColor = () => {
    switch (currentStatus) {
      case 'occupied': 
        return 'from-red-500 to-red-600';
      case 'cleaning': 
        return 'from-yellow-400 to-yellow-500';
      default: 
        return 'from-blue-500 to-blue-600';
    }
  };

  const getStatusText = () => {
    switch (currentStatus) {
      case 'occupied': 
        return 'Ocupada';
      case 'cleaning': 
        return 'Limpieza';
      default: 
        return 'Disponible';
    }
  };

  // Verificar si está bloqueada
  const currentUser = getUserData();
  const isLockedByOther = lockedBy && currentUser && lockedBy !== currentUser.email;
  const isLockedByMe = lockedBy && currentUser && lockedBy === currentUser.email;

  return (
    <button
      onDoubleClick={onDoubleClick}
      disabled={isLockedByOther}
      className={`relative p-3 sm:p-4 rounded-lg sm:rounded-xl shadow-lg transition transform hover:scale-105 flex flex-col items-center justify-center bg-gradient-to-br ${getStatusColor()} text-white min-h-[80px] sm:min-h-[100px] ${
        isLockedByOther ? 'opacity-60 cursor-not-allowed hover:scale-100' : ''
      }`}
    >
      {/* OVERLAY DE BLOQUEO POR OTRO USUARIO */}
      {isLockedByOther && (
        <div className="absolute inset-0 bg-black/40 rounded-lg sm:rounded-xl flex items-center justify-center z-20">
          <div className="flex flex-col items-center gap-1 bg-white/90 rounded-lg px-3 py-2">
            <Lock className="w-5 h-5 text-red-600" />
            <span className="text-xs font-semibold text-red-600 text-center">
              En facturación
            </span>
            <span className="text-[10px] text-gray-600 text-center max-w-[100px] truncate">
              {lockedBy.split('@')[0]}
            </span>
          </div>
        </div>
      )}

      {/* 🆕 CANDADO VERDE: SOLO MOSTRAR SI ESTOY YO Y ESTÁ EN LIMPIEZA */}
      {isLockedByMe && currentStatus === 'cleaning' && (
        <div className="absolute top-2 left-2 bg-green-500 rounded-full p-1.5 shadow-lg z-10">
          <Lock className="w-4 h-4 text-white" />
        </div>
      )}

      {/* Icono de Ocupada por Reserva */}
      {currentStatus === 'occupied' && room.reserva && (
        <div
          className="absolute top-2 left-2 flex items-center gap-1 bg-purple-500 rounded-full pl-1.5 pr-2 py-1 shadow-lg z-10"
          title={`Reservada por ${room.reserva.nombre_cliente || 'cliente'} · ${room.reserva.minutos || 0} min`}
        >
          <CalendarCheck className="w-4 h-4 text-white" />
          <span className="text-[10px] font-bold text-white">{room.reserva.minutos || 0}m</span>
        </div>
      )}

      {/* Icono de Amanecida */}
      {(room.amanecida_activa === true || room.amanecida_activa === 1) && currentStatus !== 'cleaning' && (
        <div className="absolute top-2 right-2 bg-yellow-400 rounded-full p-1.5 shadow-lg z-10 animate-pulse">
          <Moon className="w-5 h-5 text-yellow-900 fill-yellow-900" />
        </div>
      )}

      {/* Icono de Reserva Próxima (solo si está disponible) */}
      {currentStatus === 'available' && tieneReservaProxima && (
        <div className="absolute top-2 right-2 bg-purple-500 rounded-full p-1.5 shadow-lg z-10" title="Tiene reserva próxima">
          <CalendarClock className="w-5 h-5 text-white" />
        </div>
      )}

      {/* Icono de Escoba */}
      {currentStatus === 'cleaning' && (
        <div className="absolute top-2 right-2 bg-white rounded-full p-1.5 shadow-lg z-10">
          <Brush className="w-5 h-5 text-yellow-600" />
        </div>
      )}
      
      {/* Número de habitación */}
      <div className="relative mb-2">
        <div className="absolute inset-0 text-6xl sm:text-7xl font-black opacity-20 blur-sm">
          {room.id}
        </div>
        <div className="relative text-4xl sm:text-5xl font-black">
          {room.id}
        </div>
      </div>
      
      {/* Hora y minutos */}
      {(room.time && currentStatus === 'occupied') && (
        <div className="flex items-center justify-center gap-2 bg-black/30 rounded-lg px-2 py-1 mb-1">
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span className="text-xs sm:text-sm font-semibold">{room.time}</span>
          </div>
          <div className="text-xs font-bold border-l border-white/30 pl-2">
            {minutosTranscurridos} min
          </div>
        </div>
      )}
      
      {/* Estado */}
      {(!room.time || currentStatus === 'cleaning') && (
        <div className="text-xs opacity-75 mb-1">{getStatusText()}</div>
      )}
      
      {/* Tipo de habitación */}
      {room.tipo && (
        <div className="text-xs opacity-90 font-medium bg-black/20 rounded px-2 py-0.5">
          {room.tipo.nombre}
        </div>
      )}
    </button>
  );
};

export default RoomCard;