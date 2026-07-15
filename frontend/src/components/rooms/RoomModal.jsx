import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Save, DollarSign, Moon, CalendarCheck } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { useConfig } from '../../context/ConfigContext';
import { getAvailableProducts, refreshProducts } from '../../data/products';
import RoomService from '../../services/RoomService';
import HabitacionesService from '../../services/HabitacionesService';
import VentaService from '../../services/VentaService';
import ArqueoService from '../../services/ArqueoService';
import { useModal } from '../common/ModalComponents';
import { getColombiaTime, calculateDuration } from '../../utils/colombiaTime';
import AuthService from '../../services/AuthService'; 
import { getUserData } from '../../utils/getUserData';
import ConfirmDialog from '../common/ConfirmDialog';

const RoomModal = () => {
  const { 
    selectedRoom, 
    showRoomModal, 
    setShowRoomModal, 
    rooms, 
    setRooms, 
    setSales, 
    sales, 
    setTotalSales
  } = useAppContext();

  // 👇 Usar el hook de modales
  const { showConfirm, showAlert, ModalComponents } = useModal();

  // Obtener configuración
  const { config } = useConfig();
  const cleanupTimeMinutes = config?.cleanupTimeMinutes || 8;
  const defaultAmanecidaPrice = config?.amanecidaPrice || 50000;

  const [roomProducts, setRoomProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [hourlyRate, setHourlyRate] = useState(40000);
  const [currentDuration, setCurrentDuration] = useState(0);
  const [currentExitTime, setCurrentExitTime] = useState('');
  const [availableProducts, setAvailableProducts] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState({
    efectivo: '',
    nequi: '',
    datafono: ''
  });

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const [isAmanecida, setIsAmanecida] = useState(false);
  const [amanecidaPrice, setAmanecidaPrice] = useState(defaultAmanecidaPrice);
  const [mostrarBotonEliminar, setMostrarBotonEliminar] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
  });

  // Función mejorada para calcular duración con soporte multi-día
  const calculateDurationMultiDay = (entryTime, exitTime) => {
    if (!entryTime || !exitTime) return 0;

    const [entryHours, entryMinutes, entrySeconds] = entryTime.split(':').map(Number);
    const [exitHours, exitMinutes, exitSeconds] = exitTime.split(':').map(Number);

    const entryTotalMinutes = entryHours * 60 + entryMinutes;
    const exitTotalMinutes = exitHours * 60 + exitMinutes;

    let durationMinutes = exitTotalMinutes - entryTotalMinutes;

    if (durationMinutes < 0) {
      durationMinutes += 24 * 60;
    }

    return durationMinutes;
  };

  const calcularPrecioHabitacion = (minutosTranscurridos, precios) => {
    if (!precios || Object.keys(precios).length === 0) {
      return 40000;
    }

    const rangos = Object.keys(precios)
      .map(minutos => parseInt(minutos))
      .sort((a, b) => a - b);

    for (const rango of rangos) {
      if (minutosTranscurridos <= rango) {
        return precios[rango.toString()];
      }
    }

    return precios[rangos[rangos.length - 1].toString()];
  };

  // 🆕 Suma minutos a una hora "HH:MM:SS" y devuelve "HH:MM" (con soporte multi-día)
  const sumarMinutosAHora = (horaStr, minutosASumar) => {
    if (!horaStr) return '--:--';
    const [h, m] = horaStr.split(':').map(Number);
    let totalMin = (h * 60 + m + minutosASumar) % (24 * 60);
    const horas = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return `${String(horas).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  };

  // 🆕 Formatea fecha_entrada de la reserva SIN pasar por Date/toLocaleString,
  // para evitar que el navegador aplique su propio huso horario y cambie la hora / am-pm.
  const formatFechaReservaSinTZ = (iso) => {
    if (!iso) return '';
    const [fecha, horaCompleta] = iso.split(/[T ]/);
    if (!fecha || !horaCompleta) return iso;
    const [anio, mes, dia] = fecha.split('-');
    const hora = horaCompleta.substring(0, 5); // HH:MM
    return `${dia}/${mes}/${anio.slice(2)} ${hora}`;
  };

  // 🆕 Datos derivados de la reserva (si la habitación se ingresó por reserva)
  const reservaMinutos = selectedRoom?.reserva ? (parseInt(selectedRoom.reserva.minutos) || 0) : 0;
  const dentroDeReserva = !!(selectedRoom?.reserva && !isAmanecida && currentDuration < reservaMinutos);
  const minutosFacturables = selectedRoom?.reserva ? Math.max(0, currentDuration - reservaMinutos) : currentDuration;

  useEffect(() => {
    if (showRoomModal) {
      loadProducts();
    }
  }, [showRoomModal]);

  useEffect(() => {
    if (selectedRoom) {
      setRoomProducts(selectedRoom.products || []);
      setIsAmanecida(selectedRoom.isAmanecida || false);
    }
  }, [selectedRoom]);

  useEffect(() => {
    setAmanecidaPrice(defaultAmanecidaPrice);
  }, [defaultAmanecidaPrice]);

  useEffect(() => {
    const cargarProductosTemp = async () => {
      if (selectedRoom && selectedRoom.status === 'occupied') {
        try {
          const result = await HabitacionesService.getProductosTemp(selectedRoom.id);
          if (result.success && result.data.length > 0) {
            setRoomProducts(result.data);
          }

          const amanecidaResult = await HabitacionesService.obtenerAmanecida(selectedRoom.id);
          if (amanecidaResult.success && amanecidaResult.data) {
            setIsAmanecida(amanecidaResult.data.amanecida_activa);
            setAmanecidaPrice(amanecidaResult.data.amanecida_precio || defaultAmanecidaPrice);
          }
        } catch (error) {
          console.error('Error al cargar datos temporales:', error);
        }
      }
    };

    if (showRoomModal && selectedRoom) {
      cargarProductosTemp();
    }
  }, [showRoomModal, selectedRoom]);

  useEffect(() => {
    if (!selectedRoom || !selectedRoom.entryTime || !showRoomModal) return;

    const updatePriceAndDuration = () => {
      // 🌍 OBTENER HORA ACTUAL DE COLOMBIA (UTC-5)
      // Sin requests, sin axios, sin backend
      const exitTime = getColombiaTime();
      
      // Calcular duración
      const duration = calculateDuration(selectedRoom.entryTime, exitTime);
      
      setCurrentExitTime(exitTime);
      setCurrentDuration(duration);
      
      // Mostrar botón eliminar solo si han pasado menos de 5 minutos
      setMostrarBotonEliminar(duration < 5);
      
      if (!isAmanecida) {
        if (selectedRoom.reserva) {
          const minReserva = parseInt(selectedRoom.reserva.minutos) || 0;
          if (duration < minReserva) {
            // 🆕 Dentro del tiempo cubierto por la reserva: ya fue pagada al reservar, no suma al total
            setHourlyRate(0);
          } else if (selectedRoom.tipo && selectedRoom.tipo.precios) {
            // 🆕 Se cumplió el tiempo reservado: a partir de aquí corre como un ingreso normal
            const minutosExcedente = duration - minReserva;
            const precioCalculado = calcularPrecioHabitacion(minutosExcedente, selectedRoom.tipo.precios);
            setHourlyRate(precioCalculado);
          }
        } else if (selectedRoom.tipo && selectedRoom.tipo.precios) {
          const precioCalculado = calcularPrecioHabitacion(duration, selectedRoom.tipo.precios);
          setHourlyRate(precioCalculado);
        }
      } else {
        setHourlyRate(amanecidaPrice);
      }
    };

    // Primera actualización inmediata
    updatePriceAndDuration();
    
    // Actualizar cada segundo
    const interval = setInterval(updatePriceAndDuration, 1000);

    // Limpiar al desmontar
    return () => clearInterval(interval);
}, [selectedRoom, showRoomModal, isAmanecida, amanecidaPrice]);

// 🆕 DESBLOQUEAR AUTOMÁTICAMENTE AL CERRAR MODAL
  useEffect(() => {
    // Función de limpieza que se ejecuta cuando el modal se cierra
    return () => {
      if (selectedRoom && showRoomModal) {
        const currentUser = AuthService.getCurrentUser();
        if (currentUser) {
          // Desbloquear al desmontar el componente
          HabitacionesService.desbloquearHabitacion(selectedRoom.id, currentUser.email)
            .then(() => {
              console.log('🔓 Habitación desbloqueada al cerrar modal');
            })
            .catch(err => {
              console.error('Error desbloqueando al cerrar modal:', err);
            });
        }
      }
    };
  }, [selectedRoom, showRoomModal]);

  // 🆕 DESBLOQUEAR AL DESMONTAR EL COMPONENTE (por si cierran navegador)
  useEffect(() => {
    return () => {
      if (selectedRoom && showRoomModal) {
        const currentUser = getUserData();
        if (currentUser) {
          HabitacionesService.desbloquearHabitacion(selectedRoom.id, currentUser.email)
            .catch(err => console.error('Error al desmontar:', err));
        }
      }
    };
  }, [selectedRoom, showRoomModal]);

  // 🆕 TAMBIÉN DESBLOQUEAR AL HACER CLICK EN LA X O CERRAR MODAL
  const handleCloseModal = async () => {
    /*const currentUser = AuthService.getCurrentUser();
    
    if (currentUser && selectedRoom) {
      try {
        await HabitacionesService.desbloquearHabitacion(selectedRoom.id, currentUser.email);
        console.log('🔓 Habitación desbloqueada manualmente');
      } catch (error) {
        console.error('Error desbloqueando:', error);
      }
    }
    
    setShowRoomModal(false);*/
    await desbloquearHabitacion(); // 🔓 Desbloquear primero
    setShowRoomModal(false);
  };

  // 🆕 FUNCIÓN HELPER PARA DESBLOQUEAR
  const desbloquearHabitacion = async () => {
    const currentUser = getUserData();
    if (currentUser && selectedRoom) {
      try {
        await HabitacionesService.desbloquearHabitacion(selectedRoom.id, currentUser.email);
        console.log('🔓 Habitación desbloqueada');
      } catch (error) {
        console.error('Error desbloqueando:', error);
      }
    }
  };

  const loadProducts = async () => {
    setIsLoadingProducts(true);
    const products = await getAvailableProducts();
    setAvailableProducts(products);
    setIsLoadingProducts(false);
  };

  if (!showRoomModal || !selectedRoom) return null;

  const total = RoomService.calculateTotal(roomProducts, hourlyRate);

  // 🔥 VERIFICAR SI HAY PRODUCTOS QUE EXCEDEN INVENTARIO
  const hayProductosExcedidos = roomProducts.some(product => {
    const productoDisponible = availableProducts.find(p => p.code === product.code);
    return productoDisponible && product.quantity > productoDisponible.cantidad;
  });

  const filteredProducts = availableProducts.filter(p => 
    (p.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.code?.includes(searchTerm)) &&
    p.cantidad > 0
  );

  const addProduct = (product) => {
    if (product.cantidad <= 0) {
      showAlert('Inventario Insuficiente', 'Producto sin cantidad disponible', 'error');
      return;
    }

    const existing = roomProducts.find(p => p.code === product.code);
    if (existing) {
      if (existing.quantity >= product.cantidad) {
        showAlert('Cantidad Insuficiente', `Solo hay ${product.cantidad} unidades disponibles`, 'warning');
        return;
      }
      setRoomProducts(roomProducts.map(p => 
        p.code === product.code ? { ...p, quantity: p.quantity + 1 } : p
      ));
    } else {
      setRoomProducts([...roomProducts, { ...product, quantity: 1 }]);
    }
  };

  const removeProduct = (code) => {
    setRoomProducts(roomProducts.filter(p => p.code !== code));
  };

  const updateQuantity = (code, quantity) => {
    const product = availableProducts.find(p => p.code === code);
    
    if (quantity < 1) {
      removeProduct(code);
      return;
    }

    if (product && quantity > product.cantidad) {
      showAlert('Cantidad Insuficiente', `Solo hay ${product.cantidad} unidades disponibles`, 'warning');
      return;
    }

    setRoomProducts(roomProducts.map(p => 
      p.code === code ? { ...p, quantity } : p
    ));
  };

  const toggleAmanecida = () => {
    const newIsAmanecida = !isAmanecida;
    setIsAmanecida(newIsAmanecida);
    
    if (newIsAmanecida) {
      setHourlyRate(amanecidaPrice);
    } else {
      if (selectedRoom.tipo && selectedRoom.tipo.precios) {
        const precioCalculado = calcularPrecioHabitacion(currentDuration, selectedRoom.tipo.precios);
        setHourlyRate(precioCalculado);
      }
    }
  };

  const handleSave = async () => {
    try {
      const productosParaGuardar = roomProducts.map(p => ({
        code: p.code,
        description: p.description,
        quantity: p.quantity,
        price: p.price
      }));

      const result = await HabitacionesService.guardarProductosTemp(
        selectedRoom.id, 
        productosParaGuardar
      );

      if (result.success) {
        if (isAmanecida) {
          await HabitacionesService.guardarAmanecida(selectedRoom.id, amanecidaPrice);
        } else {
          await HabitacionesService.eliminarAmanecida(selectedRoom.id);
        }

        setRooms(rooms.map(r => 
          r.id === selectedRoom.id ? { 
            ...r, 
            products: roomProducts,
            isAmanecida: isAmanecida,
            amanecidaPrice: isAmanecida ? amanecidaPrice : null
          } : r
        ));
        
        // 🔓 DESBLOQUEAR AL GUARDAR
        await desbloquearHabitacion();
        
        setShowRoomModal(false);
        
        await refreshProducts();
        await loadProducts();
      } else {
        showAlert('Error al Guardar', result.error, 'error');
      }
    } catch (error) {
      console.error('Error al guardar productos:', error);
      showAlert('Error', 'Error al guardar productos: ' + error.message, 'error');
    }
  };


  const handleOpenPaymentModal = () => {
    setPaymentMethod({
      efectivo: total.toString(),
      nequi: '',
      datafono: ''
    });
    setShowPaymentModal(true);
  };

  const handleConfirmInvoice = async () => {
    if (isProcessingPayment) return;
    setIsProcessingPayment(true);

    const efectivo = parseFloat(paymentMethod.efectivo) || 0;
    const nequi = parseFloat(paymentMethod.nequi) || 0;
    const datafono = parseFloat(paymentMethod.datafono) || 0;
    const totalPagado = efectivo + nequi + datafono;

    if (totalPagado !== total) {
      showAlert(
        'Total Incorrecto',
        `El total pagado (${totalPagado.toLocaleString()}) no coincide con el total de la factura (${total.toLocaleString()})`,
        'error'
      );
      setIsProcessingPayment(false);
      return;
    }

    const arqueoRes = await ArqueoService.getArqueoActivo();

    if (!arqueoRes.success) {
      showAlert('Error', 'No se pudo verificar el arqueo activo.', 'error');
      setIsProcessingPayment(false);
      return;
    }

    const arqueoActivo = arqueoRes.data.numero_arqueo;
    const arqueoLocal  = parseInt(localStorage.getItem('numero_arqueo')) || null;

    if (arqueoLocal !== arqueoActivo) {
      console.warn(`⚠️ Arqueo desactualizado: local=${arqueoLocal}, activo=${arqueoActivo}`);
      localStorage.setItem('numero_arqueo', arqueoActivo);
    }

    // 🔥 VALIDAR INVENTARIO ANTES DE FACTURAR
    const productosConExceso = [];
    for (const producto of roomProducts) {
      const productoDisponible = availableProducts.find(p => p.code === producto.code);
      if (productoDisponible && producto.quantity > productoDisponible.cantidad) {
        productosConExceso.push({
          descripcion: producto.description,
          solicitado: producto.quantity,
          disponible: productoDisponible.cantidad
        });
      }
    }

    if (productosConExceso.length > 0) {
      const mensajeError = productosConExceso.map(p => 
        `• ${p.descripcion}: Solicitado ${p.solicitado}, Disponible ${p.disponible}`
      ).join('\n');
      
      showAlert(
        'Inventario Insuficiente',
        `No se puede facturar. Los siguientes productos exceden el inventario disponible:\n\n${mensajeError}`,
        'error'
      );
      setIsProcessingPayment(false);
      return;
    }

    try {
      // 🆕 OBTENER USUARIO ACTUAL
      const currentUser = getUserData();
      
      const ventaData = {
        id_habitacion: selectedRoom.id,
        entryTime: selectedRoom.entryTime,
        exitTime: currentExitTime,
        duration: currentDuration,
        hourlyRate: hourlyRate,
        efectivo: efectivo,
        nequi: nequi,
        datafono: datafono,
        amanecida_activa: parseInt(isAmanecida ? 1 : 0),
        id_usuario: currentUser ? currentUser.id : null,  // 🆕 AGREGAR
        reserva: selectedRoom.reserva ? selectedRoom.reserva.id : 0,  // 🆕 id de la reserva usada, 0 si no hubo
        products: roomProducts.map(p => ({
          code: p.code,
          description: p.description,
          quantity: p.quantity,
          price: p.price
        })),
      };

      const result = await VentaService.facturar(ventaData);

      if (!result.success) {
        showAlert('Error al Facturar', result.error, 'error');
        return;
      }

      await HabitacionesService.actualizarEstado(selectedRoom.id, 'cleaning');
      await HabitacionesService.eliminarAmanecida(selectedRoom.id);
      
      window.dispatchEvent(new CustomEvent('recargarHabitaciones'));

      const invoiceData = result.data;
      const ventaId = invoiceData.id_venta;

      setRooms(prevRooms => prevRooms.map(r => {
        if (r.id === selectedRoom.id) {
          return {
            ...r,
            status: 'cleaning',
            exitTime: currentExitTime,
            duration: currentDuration,
            invoice: invoiceData.invoiceNumber,
            ventaId: ventaId,
            products: [],
            isAmanecida: false,
            amanecida_activa: 0,
            time: null,
            entryTime: null
          };
        }
        return r;
      }));

      // Desbloquear al facturar
      await desbloquearHabitacion();

      setShowRoomModal(false);
      setShowPaymentModal(false);
      setPaymentMethod({ efectivo: '', nequi: '', datafono: '' });
      
      // El historial se guarda automáticamente en el backend al facturar
      
      setTimeout(async () => {
        try {
          const updateResult = await HabitacionesService.actualizarEstado(
            selectedRoom.id, 
            'available'
          );
          
          if (updateResult.success) {
            setRooms(prevRooms => prevRooms.map(r => {
              if (r.id === selectedRoom.id && r.status === 'cleaning') {
                return {
                  ...r,
                  status: 'available',
                  time: null,
                  entryTime: null,
                  exitTime: null,
                  duration: 0,
                  invoice: null,
                  products: [],
                  isAmanecida: false
                };
              }
              return r;
            }));
          }
        } catch (error) {
          console.error('Error al cambiar estado a disponible:', error);
        }
      }, cleanupTimeMinutes * 60 * 1000);
      
      await refreshProducts();
      await loadProducts();
    } catch (error) {
      console.error('Error al facturar:', error);
      showAlert('Error', 'Error al generar la factura: ' + error.message, 'error');
    } finally {
      setIsProcessingPayment(false);
    }   
  };

  const handleEliminarFactura = () => {
    setDeleteConfirm({
      isOpen: true,
    });
  };

  const confirmDelete = async () => {
    setDeleteConfirm({ isOpen: false, tipo: null });

    try {
      // 🆕 1. OBTENER USUARIOS
      const currentUser = getUserData();
      const id_usuario_accion = currentUser ? currentUser.id : null;
      
      // 🆕 2. OBTENER id_usuario_activo desde estado_habitacion
      let id_usuario_activo = null;
      try {
        const estadoResult = await HabitacionesService.getEstadoHabitacion(selectedRoom.id);
        if (estadoResult.success && estadoResult.data) {
          id_usuario_activo = estadoResult.data.id_usuario_activo;
        }
      } catch (error) {
        console.error('Error obteniendo usuario activo:', error);
      }

      // 3. Actualizar estado a available
      const estadoUpdateResult = await HabitacionesService.actualizarEstado(selectedRoom.id, 'available');
      if (!estadoUpdateResult.success) {
        alert('Error al actualizar estado: ' + estadoUpdateResult.error);
        return;
      }

      // 4. Limpiar productos temporales
      if (roomProducts.length > 0) {
        const limpiarResult = await HabitacionesService.limpiarProductosTemp(selectedRoom.id);
        if (!limpiarResult.success) {
          console.error('Error al limpiar productos:', limpiarResult.error);
        }
      }

      // 5. Registrar en habitaciones_eliminadas (tu tabla actual)
      const registroResult = await HabitacionesService.registrarEliminada(
        selectedRoom.id,
        {
          id_habitacion: selectedRoom.id,
          minutos: currentDuration,
          arqueo: parseInt(localStorage.getItem('numero_arqueo')) || 0
        }
      );
      
      if (!registroResult.success) {
        console.error('Error al registrar eliminada:', registroResult.error);
      }

      // 🆕 6. GUARDAR EN HISTORIAL
      if (id_usuario_activo && id_usuario_accion) {
        try {
          const historialData = {
            id_usuario_activo: id_usuario_activo,
            id_usuario_accion: id_usuario_accion,
            id_habitacion: selectedRoom.id,
            nombre_habitacion: selectedRoom.id.toString(),
            hora_ingreso: selectedRoom.entryTime,
            hora_salida: currentExitTime,
            minutos_transcurridos: currentDuration,
            arqueo: parseInt(localStorage.getItem('numero_arqueo')) || 0
          };

          const historialResult = await HabitacionesService.guardarEliminacionHistorial(historialData);
          
          if (historialResult.success) {
            console.log('📝 Eliminación guardada en historial');
          } else {
            console.error('Error guardando historial:', historialResult.error);
          }
        } catch (error) {
          console.error('⚠️ Error guardando historial:', error);
          // No fallar la eliminación si falla el historial
        }
      } else {
        console.warn('⚠️ No se pudo guardar en historial - falta usuario activo o actual');
      }

      // 7. Eliminar amanecida
      if (isAmanecida) {
        await HabitacionesService.eliminarAmanecida(selectedRoom.id);
      }

      // 8. Actualizar estado local
      setRooms(prevRooms => prevRooms.map(r => {
        if (r.id === selectedRoom.id) {
          return {
            ...r,
            status: 'available',
            time: null,
            entryTime: null,
            exitTime: null,
            duration: 0,
            invoice: null,
            products: [],
            isAmanecida: false,
            amanecida_activa: 0
          };
        }
        return r;
      }));

      // 9. Recargar y cerrar
      window.dispatchEvent(new CustomEvent('recargarHabitaciones'));
      await refreshProducts();
      await loadProducts();
      
      setShowRoomModal(false);
      
      //alert('Factura eliminada exitosamente');
    } catch (error) {
      console.error('Error al eliminar factura:', error);
      alert('Error al eliminar factura: ' + error.message);
    }
  };

  return (
    <>
      {/* Modal Principal */}
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 sm:p-4">
        <div className="bg-white rounded-lg sm:rounded-xl shadow-2xl w-full max-w-6xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-3 sm:p-6 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-3xl font-bold">HABITACIÓN No: {selectedRoom.nombre}</h2>
                <p className="text-xs sm:text-sm text-blue-100">Factura No: {selectedRoom.invoice || 'Pendiente'}</p>
                {selectedRoom.tipo && (
                  <p className="text-xs text-blue-200">Tipo: {selectedRoom.tipo.nombre}</p>
                )}
                {isAmanecida ? (
                  <div className="flex items-center gap-2 mt-2 bg-yellow-500/30 rounded-lg px-3 py-1 w-fit">
                    <Moon className="w-4 h-4" />
                    <span className="text-sm font-semibold">AMANECIDA - ${amanecidaPrice.toLocaleString()}</span>
                  </div>
                ): null}
                {selectedRoom.reserva ? (
                  <div className="flex items-center gap-2 mt-2 bg-purple-500/30 rounded-lg px-3 py-1 w-fit">
                    <CalendarCheck className="w-4 h-4" />
                    <span className="text-sm font-semibold">
                      RESERVADA{selectedRoom.reserva.nombre_cliente ? ` - ${selectedRoom.reserva.nombre_cliente}` : ''}
                      {selectedRoom.reserva.fecha_entrada && (
                        <> · {formatFechaReservaSinTZ(selectedRoom.reserva.fecha_entrada)}</>
                      )}
                      {reservaMinutos > 0 && (
                        <> · {reservaMinutos} min (cubre hasta las {sumarMinutosAHora(selectedRoom.entryTime, reservaMinutos)})</>
                      )}
                      {selectedRoom.reserva.valor_pagado !== undefined && selectedRoom.reserva.valor_pagado !== null && (
                        <> · ${parseFloat(selectedRoom.reserva.valor_pagado || 0).toLocaleString()}</>
                      )}
                    </span>
                  </div>
                ) : null}
              </div>
              <button onClick={handleCloseModal} className="p-1.5 sm:p-2 hover:bg-white/20 rounded-lg">
                <X className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>
            
            <div className="grid grid-cols-3 gap-2 sm:gap-4 mt-3 sm:mt-4 bg-white/10 rounded-lg p-2 sm:p-4">
              <div>
                <p className="text-xs text-blue-200">ENTRADA</p>
                <p className="text-base sm:text-2xl font-bold">{selectedRoom.entryTime || '--:--:--'}</p>
              </div>
              <div>
                <p className="text-xs text-blue-200">SALIDA</p>
                <p className="text-base sm:text-2xl font-bold">{currentExitTime || '--:--:--'}</p>
              </div>
              <div>
                <p className="text-xs text-blue-200">MINUTOS</p>
                <p className="text-base sm:text-2xl font-bold">{currentDuration}</p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden flex flex-col p-3 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-6 flex-1 overflow-hidden">
              {/* Productos Disponibles */}
              <div className="flex flex-col min-h-0">
                <h3 className="text-base sm:text-lg font-bold text-gray-800 mb-2 sm:mb-3 flex-shrink-0">Productos Disponibles</h3>
                <input
                  type="text"
                  placeholder="Buscar producto..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="px-3 py-2 sm:px-4 sm:py-2 border-2 border-gray-300 rounded-lg mb-2 sm:mb-3 focus:border-blue-500 focus:outline-none text-sm sm:text-base flex-shrink-0"
                />
                <div className="flex-1 overflow-y-auto border-2 border-gray-200 rounded-lg min-h-0">
                  {isLoadingProducts ? (
                    <div className="flex items-center justify-center h-full">
                      <p className="text-gray-500">Cargando productos...</p>
                    </div>
                  ) : (
                    <table className="w-full text-xs sm:text-sm">
                      <thead className="bg-gray-100 sticky top-0">
                        <tr>
                          <th className="px-2 sm:px-3 py-2 text-left">Código</th>
                          <th className="px-2 sm:px-3 py-2 text-left hidden sm:table-cell">Descripción</th>
                          <th className="px-2 sm:px-3 py-2 text-left sm:hidden">Desc.</th>
                          <th className="px-2 sm:px-3 py-2 text-right">Precio</th>
                          <th className="px-2 sm:px-3 py-2 text-right">Disponible</th>
                          <th className="px-2 sm:px-3 py-2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.map(product => (
                          <tr key={product.code} className="border-b hover:bg-blue-50">
                            <td className="px-2 sm:px-3 py-2 font-semibold">{product.code}</td>
                            <td className="px-2 sm:px-3 py-2 text-xs sm:text-sm">{product.description}</td>
                            <td className="px-2 sm:px-3 py-2 text-right">${product.price.toLocaleString()}</td>
                            <td className="px-2 sm:px-3 py-2 text-right">
                              <span className={`font-semibold ${product.cantidad <= 10 ? 'text-red-600' : 'text-green-600'}`}>
                                {product.cantidad}
                              </span>
                            </td>
                            <td className="px-2 sm:px-3 py-2">
                              <button
                                onClick={() => addProduct(product)}
                                disabled={product.cantidad <= 0}
                                className="p-1 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
                              >
                                <Plus className="w-3 h-3 sm:w-4 sm:h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Productos Agregados */}
              <div className="flex flex-col min-h-0">
                <h3 className="text-base sm:text-lg font-bold text-gray-800 mb-2 sm:mb-3 flex-shrink-0">Productos Agregados</h3>
                <div className="flex-1 overflow-y-auto border-2 border-gray-200 rounded-lg min-h-0">
                  {roomProducts.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                      No hay productos agregados
                    </div>
                  ) : (
                    <table className="w-full text-xs sm:text-sm">
                      <thead className="bg-gray-100 sticky top-0">
                        <tr>
                          <th className="px-2 sm:px-3 py-2 text-left">Descripción</th>
                          <th className="px-2 sm:px-3 py-2 text-center">Cant.</th>
                          <th className="px-2 sm:px-3 py-2 text-right hidden sm:table-cell">Precio</th>
                          <th className="px-2 sm:px-3 py-2 text-right">Total</th>
                          <th className="px-2 sm:px-3 py-2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {roomProducts.map(product => {
                          const productoDisponible = availableProducts.find(p => p.code === product.code);
                          const excedeInventario = productoDisponible && product.quantity > productoDisponible.cantidad;
                          
                          return (
                            <tr key={product.code} className={`border-b ${excedeInventario ? 'bg-red-50 hover:bg-red-100' : 'hover:bg-gray-50'}`}>
                              <td className="px-2 sm:px-3 py-2">
                                <div className="flex flex-col">
                                  <span className="text-xs sm:text-sm">{product.description}</span>
                                  {excedeInventario && (
                                    <span className="text-xs text-red-600 font-semibold">
                                      ⚠️ Excede inventario ({productoDisponible.cantidad} disp.)
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-2 sm:px-3 py-2">
                                <input
                                  type="number"
                                  min="1"
                                  value={product.quantity}
                                  onChange={(e) => updateQuantity(product.code, parseInt(e.target.value) || 1)}
                                  className={`w-12 sm:w-16 px-1 sm:px-2 py-1 border rounded text-center text-xs sm:text-sm ${
                                    excedeInventario ? 'border-red-500 bg-red-50' : ''
                                  }`}
                                />
                              </td>
                              <td className="px-2 sm:px-3 py-2 text-right hidden sm:table-cell">${product.price.toLocaleString()}</td>
                              <td className="px-2 sm:px-3 py-2 text-right font-semibold">${(product.price * product.quantity).toLocaleString()}</td>
                              <td className="px-2 sm:px-3 py-2">
                                <button
                                  onClick={() => removeProduct(product.code)}
                                  className="p-1 bg-red-500 text-white rounded hover:bg-red-600"
                                >
                                  <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="mt-3 sm:mt-4 space-y-2 flex-shrink-0">
                  <button
                    onClick={toggleAmanecida}
                    className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg font-semibold transition-all text-sm ${
                      isAmanecida 
                        ? 'bg-yellow-500 text-white hover:bg-yellow-600' 
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    <Moon className="w-4 h-4" />
                    {isAmanecida ? 'AMANECIDA ACTIVADA' : 'Activar Amanecida'}
                  </button>

                  {isAmanecida ? (
                    <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-gray-700 whitespace-nowrap">
                          Precio Amanecida
                        </label>
                        <div className="flex-1 relative">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-600 text-xs">$</span>
                          <input
                            type="number"
                            value={amanecidaPrice}
                            onChange={(e) => {
                              const newPrice = parseFloat(e.target.value) || 0;
                              setAmanecidaPrice(newPrice);
                              setHourlyRate(newPrice);
                            }}
                            className="w-full pl-6 pr-2 py-1.5 text-xs border border-yellow-400 rounded focus:border-yellow-500 focus:outline-none font-semibold"
                            placeholder="50000"
                          />
                        </div>
                        <button
                          onClick={() => {
                            setAmanecidaPrice(defaultAmanecidaPrice);
                            setHourlyRate(defaultAmanecidaPrice);
                          }}
                          className="px-2 py-1.5 bg-yellow-500 text-white rounded hover:bg-yellow-600 text-xs font-semibold"
                        >
                          Reset
                        </button>
                      </div>
                    </div>
                  ): null}

                  <div className="bg-gray-50 rounded-lg p-2.5 space-y-1.5">
                    {!dentroDeReserva && (
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-700">
                          {isAmanecida ? 'Amanecida:' : `Tarifa (${minutosFacturables} min):`}
                        </span>
                        <span className="font-semibold text-gray-900">${hourlyRate.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-700">Productos:</span>
                      <span className="font-semibold text-gray-900">${roomProducts.reduce((sum, p) => sum + (p.price * p.quantity), 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold text-blue-600 pt-1.5 border-t-2">
                      <span>TOTAL:</span>
                      <span>${total.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="bg-gray-100 p-3 sm:p-6 flex flex-col sm:flex-row gap-2 sm:gap-4 flex-shrink-0">
            <button
              onClick={handleSave}
              className="flex items-center justify-center gap-2 px-4 py-2.5 sm:px-6 sm:py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold text-sm sm:text-base"
            >
              <Save className="w-4 h-4 sm:w-5 sm:h-5" />
              Guardar
            </button>
            <button
              onClick={handleOpenPaymentModal}
              disabled={hayProductosExcedidos}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 sm:px-6 sm:py-3 rounded-lg font-semibold text-sm sm:text-base transition ${
                hayProductosExcedidos 
                  ? 'bg-gray-400 text-gray-200 cursor-not-allowed' 
                  : 'bg-green-600 text-white hover:bg-green-700'
              }`}
              title={hayProductosExcedidos ? 'Hay productos que exceden el inventario disponible' : 'Facturar'}
            >
              <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
              {hayProductosExcedidos ? 'Inventario Insuficiente' : 'Facturar'}
            </button>
            {mostrarBotonEliminar && (
              <button
                onClick={handleEliminarFactura}
                className="flex items-center justify-center gap-2 px-4 py-2.5 sm:px-6 sm:py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-semibold text-sm sm:text-base"
                title="Eliminar factura (disponible solo durante los primeros 5 minutos)"
              >
                <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                Eliminar
              </button>
            )}
            <button
              onClick={() => setShowRoomModal(false)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 sm:px-6 sm:py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold text-sm sm:text-base"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
              Salir
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
          isOpen={deleteConfirm.isOpen}
          type="danger"
          message={`¿Está seguro de que desea eliminar la habitación No. ${selectedRoom.nombre}?\n\nEsta acción no se puede deshacer y devolverá la habitación a estado disponible.`}
          confirmText="Eliminar"
          cancelText="Cancelar"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteConfirm({ isOpen: false, tipo: null })}
        />

      {/* Modal de Método de Pago */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white p-4 sm:p-6 rounded-t-xl">
              <h3 className="text-xl sm:text-2xl font-bold">Método de Pago</h3>
              <p className="text-sm text-green-100">Complete los campos para facturar</p>
            </div>

            <div className="p-4 sm:p-6 space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-gray-600">Total a pagar:</p>
                <p className="text-2xl font-bold text-blue-600">${total.toLocaleString()}</p>
                {isAmanecida && (
                  <p className="text-xs text-yellow-600 mt-1 flex items-center gap-1">
                    <Moon className="w-3 h-3" />
                    Amanecida
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Efectivo
                </label>
                <input
                  type="number"
                  value={paymentMethod.efectivo}
                  onChange={(e) => setPaymentMethod({ ...paymentMethod, efectivo: e.target.value })}
                  placeholder="Ingrese el monto"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Nequi
                </label>
                <input
                  type="number"
                  value={paymentMethod.nequi}
                  onChange={(e) => setPaymentMethod({ ...paymentMethod, nequi: e.target.value })}
                  placeholder="Ingrese el monto"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Datáfono
                </label>
                <input
                  type="number"
                  value={paymentMethod.datafono}
                  onChange={(e) => setPaymentMethod({ ...paymentMethod, datafono: e.target.value })}
                  placeholder="Ingrese el monto"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none"
                />
              </div>

              <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-gray-700">Total ingresado:</span>
                  <span className={`text-lg font-bold ${
                    (parseFloat(paymentMethod.efectivo) || 0) + 
                    (parseFloat(paymentMethod.nequi) || 0) + 
                    (parseFloat(paymentMethod.datafono) || 0) === total 
                      ? 'text-green-600' 
                      : 'text-red-600'
                  }`}>
                    ${((parseFloat(paymentMethod.efectivo) || 0) + 
                       (parseFloat(paymentMethod.nequi) || 0) + 
                       (parseFloat(paymentMethod.datafono) || 0)).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-gray-100 p-4 sm:p-6 flex gap-3 rounded-b-xl">
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setPaymentMethod({ efectivo: '', nequi: '', datafono: '' });
                }}
                className="flex-1 px-4 py-2.5 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-semibold"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmInvoice}
                disabled={isProcessingPayment}
                className={`flex-1 px-4 py-2.5 rounded-lg font-semibold flex items-center justify-center gap-2 ${
                  isProcessingPayment
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                  }`}
                >
                {isProcessingPayment ? 'Procesando...' : 'Facturar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 👇 Componentes de modales */}
      <ModalComponents />
    </>
  );
};

export default RoomModal;