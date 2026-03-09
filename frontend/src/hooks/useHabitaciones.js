import { useState, useEffect } from 'react';
import HabitacionesService from '../services/HabitacionesService';

export const useHabitaciones = () => {
  const [habitaciones, setHabitaciones] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const cargarHabitaciones = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await HabitacionesService.getAllEstados();
      
      if (result.success) {
        setHabitaciones(result.data);
      } else {
        setError(result.error);
        console.error('Error al cargar habitaciones:', result.error);
      }
    } catch (err) {
      setError(err.message);
      console.error('Error al cargar habitaciones:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarHabitaciones();
    
    // Sincronizar cada 30 segundos
    const interval = setInterval(cargarHabitaciones, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const ocuparHabitacion = async (idHabitacion) => {
    try {
      const result = await HabitacionesService.ocuparHabitacion(idHabitacion);
      
      if (result.success) {
        await cargarHabitaciones(); // Recargar después de ocupar
      } else {
        setError(result.error);
        throw new Error(result.error);
      }
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const actualizarEstado = async (idHabitacion, status) => {
    try {
      const result = await HabitacionesService.actualizarEstado(idHabitacion, status);
      
      if (result.success) {
        await cargarHabitaciones();
      } else {
        setError(result.error);
        throw new Error(result.error);
      }
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return {
    habitaciones,
    loading,
    error,
    cargarHabitaciones,
    recargarHabitaciones: cargarHabitaciones, // 👈 AGREGAR ESTA LÍNEA
    ocuparHabitacion,
    actualizarEstado
  };
};