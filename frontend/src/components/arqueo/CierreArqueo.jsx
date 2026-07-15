import React, { useState, useEffect } from 'react';
import { Save, X, Calculator, Lock, CheckCircle, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../services/api';
import CierreArqueoService from '../../services/CierreArqueoService';
import GastosProveedoresService from '../../services/GastosProveedoresService';
import GastosEmpleadosService from '../../services/GastosEmpleadosService';
import GastosOtrosService from '../../services/GastosOtrosService';
import { imprimirConsolidado } from '../../utils/imprimirArqueo'; // helper compartido
import { usePermisos } from '../../hooks/usePermisos';
import ReservaService from '../../services/ReservaService';

// Alerta con botón de acción
const AlertWithAction = ({ type, message, onAccept }) => {
  const styles = {
    success: {
      bg: 'bg-green-50 border-green-500',
      text: 'text-green-800',
      icon: <CheckCircle className="w-5 h-5 text-green-500" />
    },
    error: {
      bg: 'bg-red-50 border-red-500',
      text: 'text-red-800',
      icon: <AlertCircle className="w-5 h-5 text-red-500" />
    },
    warning: {
      bg: 'bg-yellow-50 border-yellow-500',
      text: 'text-yellow-800',
      icon: <AlertCircle className="w-5 h-5 text-yellow-500" />
    },
    info: {
      bg: 'bg-blue-50 border-blue-500',
      text: 'text-blue-800',
      icon: <AlertCircle className="w-5 h-5 text-blue-500" />
    }
  };

  const style = styles[type] || styles.info;

  return (
    <div className={`fixed top-4 right-4 z-50 ${style.bg} border-l-4 p-4 rounded-lg shadow-lg max-w-md animate-slide-in`}>
      <div className="flex items-start gap-3">
        {style.icon}
        <div className="flex-1">
          <p className={`${style.text} font-medium whitespace-pre-line`}>{message}</p>
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <button
          onClick={onAccept}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Aceptar
        </button>
      </div>
    </div>
  );
};

// Alerta normal (sin botón)
const Alert = ({ type, message, onClose }) => {
  const styles = {
    success: {
      bg: 'bg-green-50 border-green-500',
      text: 'text-green-800',
      icon: <CheckCircle className="w-5 h-5 text-green-500" />
    },
    error: {
      bg: 'bg-red-50 border-red-500',
      text: 'text-red-800',
      icon: <AlertCircle className="w-5 h-5 text-red-500" />
    },
    warning: {
      bg: 'bg-yellow-50 border-yellow-500',
      text: 'text-yellow-800',
      icon: <AlertCircle className="w-5 h-5 text-yellow-500" />
    },
    info: {
      bg: 'bg-blue-50 border-blue-500',
      text: 'text-blue-800',
      icon: <AlertCircle className="w-5 h-5 text-blue-500" />
    }
  };

  const style = styles[type] || styles.info;

  return (
    <div className={`fixed top-4 right-4 z-50 ${style.bg} border-l-4 p-4 rounded-lg shadow-lg max-w-md animate-slide-in`}>
      <div className="flex items-start gap-3">
        {style.icon}
        <div className="flex-1">
          <p className={`${style.text} font-medium whitespace-pre-line`}>{message}</p>
        </div>
        <button onClick={onClose} className={`${style.text} hover:opacity-70`}>
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

const CierreArqueo = () => {
  const permisos = usePermisos('cerrar_arqueo');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');

  const [resumenData, setResumenData] = useState({
    ventas: 0,
    efectivo: 0,
    nequi: 0,
    datafono: 0,
    ingresoCaja: 0,
    patio: 0,
    reservas: 0,
    reservasEfectivo: 0,
    reservasTransferencia: 0,
    reservasDatafono: 0,
    reservasWeb: 0,
    proveedor: 0,
    empleados: 0,
    otros: 0,
    credito: 0
  });

  const [totales, setTotales] = useState({
    totalIngresos: 0,
    totalEgresos: 0
  });

  const [cierreData, setCierreData] = useState({
    subTotal: 0,
    cajaHoy: 0,
    cuadre: '',  // AJUSTE 1: Cambiado de 0 a '' para que inicie vacío
    totalCaja: 0,
    usarComoDefinitivo: false
  });

  const [loadingDesglose, setLoadingDesglose] = useState(true);
  const [diferencia, setDiferencia] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [alertInfo, setAlertInfo] = useState(null);

  const showAlert = (type, message, duration = 5000) => {
    setAlertInfo({ type, message, isAction: false });
    setTimeout(() => setAlertInfo(null), duration);
  };

  const showActionAlert = (type, message) => {
    setAlertInfo({ type, message, isAction: true });
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoadingDesglose(true);
        const arqueoId = parseInt(localStorage.getItem('numero_arqueo')) || null;

        const [resumen, desgloseVentas, gastosProveedores, gastosEmpleados, gastosOtros, reservasPagadas] = await Promise.all([
          CierreArqueoService.getResumen(arqueoId),
          CierreArqueoService.getDesgloseVentas(arqueoId),
          GastosProveedoresService.getGastos(arqueoId),
          GastosEmpleadosService.getGastos(arqueoId),
          GastosOtrosService.getGastos(arqueoId),
          ReservaService.getTotalPagadoPorArqueo(arqueoId)
        ]);

        if (!desgloseVentas.success) {
          showAlert('error', 'No se pudo cargar el desglose de ventas.');
        }

        // 🆕 Validar el arqueo local contra el arqueo activo real en BD (mismo chequeo que al facturar/reservar)
        let totalReservas = 0;
        let reservasEfectivo = 0, reservasTransferencia = 0, reservasDatafono = 0, reservasWeb = 0;
        if (reservasPagadas.success) {
          totalReservas = reservasPagadas.data.total_valor_pagado || 0;
          reservasEfectivo = reservasPagadas.data.efectivo || 0;
          reservasTransferencia = reservasPagadas.data.transferencia || 0;
          reservasDatafono = reservasPagadas.data.datafono || 0;
          reservasWeb = reservasPagadas.data.web || 0;
          if (!reservasPagadas.data.coincide_con_activo) {
            console.warn(
              `⚠️ Arqueo desactualizado: local=${reservasPagadas.data.arqueo_consultado}, activo=${reservasPagadas.data.arqueo_activo}`
            );
            localStorage.setItem('numero_arqueo', reservasPagadas.data.arqueo_activo);
          }
        } else {
          showAlert('error', 'No se pudo verificar el total de reservas pagadas para este arqueo.');
        }

        // Calcular los montos de cada categoría de gastos
        const proveedores = gastosProveedores.success ? gastosProveedores.data.reduce((s,x)=>s+x.monto,0) : 0;
        const empleados = gastosEmpleados.success ? gastosEmpleados.data.reduce((s,x)=>s+x.monto,0) : 0;
        const otros = gastosOtros.success ? gastosOtros.data.reduce((s,x)=>s+x.monto,0) : 0;
        const credito = (gastosProveedores.success ? gastosProveedores.data.reduce((s,x)=>s+x.credito,0) : 0) +
                        (gastosOtros.success ? gastosOtros.data.reduce((s,x)=>s+x.credito,0) : 0);

        const newResumenData = {
          ventas: resumen.ventas || 0,
          efectivo: desgloseVentas.data?.total_efectivo || 0,
          nequi: desgloseVentas.data?.total_nequi || 0,
          datafono: desgloseVentas.data?.total_datafono || 0,
          ingresoCaja: resumen.cajaMenor || 0,
          patio: resumen.patio || 0,
          reservas: totalReservas,
          reservasEfectivo: reservasEfectivo,
          reservasTransferencia: reservasTransferencia,
          reservasDatafono: reservasDatafono,
          reservasWeb: reservasWeb,
          proveedor: proveedores,
          empleados: empleados,
          otros: otros,
          credito: credito
        };

        setResumenData(newResumenData);

        const totalIngresos = (resumen.ventas || 0) + (resumen.patio || 0) + (resumen.cajaMenor || 0) + totalReservas;
        const totalEgresos = proveedores + empleados + otros;

        setTotales({ totalIngresos, totalEgresos });

        const subTotal = totalIngresos - totalEgresos;

        setCierreData(prev => ({
          ...prev,
          subTotal,
          cajaHoy: totalIngresos,
          totalCaja: (parseFloat(prev.cuadre) || 0) - subTotal  // AJUSTE 1: Manejo correcto cuando está vacío
        }));

        setDiferencia((parseFloat(cierreData.cuadre) || 0) - subTotal);  // AJUSTE 1: Manejo correcto cuando está vacío
      } catch (err) {
        console.error('Error al cargar datos:', err);
        showAlert('error', 'Error al cargar los datos del cierre.');
      } finally {
        setLoadingDesglose(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    calcularTotales();
  }, [cierreData.cuadre]);

  const calcularTotales = () => {
    const { ventas, ingresoCaja, patio, reservas, proveedor, empleados, otros } = resumenData;

    const totalIngresos = (parseFloat(ventas) || 0) + (parseFloat(ingresoCaja) || 0) + (parseFloat(patio) || 0) + (parseFloat(reservas) || 0);
    const totalEgresos = (parseFloat(proveedor) || 0) + (parseFloat(empleados) || 0) + (parseFloat(otros) || 0);

    setTotales({ totalIngresos, totalEgresos });

    const subTotal = totalIngresos - totalEgresos;
    const cuadreActual = parseFloat(cierreData.cuadre) || 0;
    const totalCaja = cuadreActual - subTotal;

    setCierreData(prev => ({
      ...prev,
      subTotal,
      cajaHoy: totalIngresos,
      totalCaja
    }));

    setDiferencia(totalCaja);
  };

  const handleResumenChange = (field, value) => {
    setResumenData({
      ...resumenData,
      [field]: parseFloat(value) || 0
    });
  };

  // AJUSTE 1: Modificado para manejar el campo vacío correctamente
  const handleCuadreChange = (value) => {
    // Si el valor está vacío, lo dejamos vacío (string vacío)
    // Si tiene valor, lo convertimos a número
    const cuadreValue = value === '' ? '' : value;
    setCierreData(prev => ({
      ...prev,
      cuadre: cuadreValue
    }));
  };

  // ========================================
  // SOLUCIÓN 1: Notificar cierre a otros usuarios vía SSE
  // ========================================
  const notificarCierreArqueo = async (arqueoAnterior, arqueoNuevo) => {
    try {
      console.log('📤 Notificando cierre de arqueo:', {
        arqueo_anterior: arqueoAnterior,
        arqueo_nuevo: arqueoNuevo
      });
      
      // Endpoint que notifica a otros usuarios conectados vía SSE
      const response = await apiRequest('/arqueo-cierre/arqueo/notificar-cierre', {
        method: 'POST',
        body: JSON.stringify({ 
          arqueo_anterior: arqueoAnterior,
          arqueo_nuevo: arqueoNuevo,
          tipo: 'CIERRE_ARQUEO'
        }),
        headers: { 'Content-Type': 'application/json' }
      });
      
      console.log('✅ Respuesta de notificación:', response);
    } catch (error) {
      console.error('❌ Error al notificar cierre de arqueo:', error);
    }
  };

  // ========================================
  // SOLUCIÓN 2: Actualizar localStorage INMEDIATAMENTE
  // ========================================
  const handleAcceptAndClose = async () => {
    try {
      // Cerrar sesión directamente (la impresión ya se ejecutó antes del modal)
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('initialPage');
      localStorage.removeItem('numero_arqueo'); // Limpiar arqueo también
      window.location.href = '/login';
    } catch (err) {
      console.error('Error al cerrar sesión:', err);
      window.location.href = '/login';
    }
  };

  // AJUSTE 2: Modificado para primero mostrar modal, luego imprimir
  const handleGuardar = async () => {
    if (!cierreData.usarComoDefinitivo) {
      showAlert('warning', 'Debe marcar la confirmación para cerrar definitivamente el arqueo de caja');
      return;
    }

    const manual = parseInt(cierreData.cuadre)

    // AJUSTE 1: Validar que el cuadre no esté vacío
    if (cierreData.cuadre === '' || cierreData.cuadre === '0' || manual === 0) {
      showAlert('warning', '❌ No puede cerrar el arqueo sin haber digitado el cuadre manual.');
      return;
    }

    try {
      setIsSaving(true);
      const arqueoId = parseInt(localStorage.getItem('numero_arqueo')) || 1;
      const ventaTotal = parseInt(resumenData.ventas + resumenData.ingresoCaja + resumenData.patio);

      const datosArqueo = {
        ventas: resumenData.ventas,
        ventas_efectivo: resumenData.efectivo,
        ventas_nequi: resumenData.nequi,
        ventas_datafono: resumenData.datafono,
        venta_total: ventaTotal,
        ingreso_caja: resumenData.ingresoCaja,
        patio: resumenData.patio,
        reservas: resumenData.reservas,               // 🆕 total pagado en reservas de este arqueo
        reservas_efectivo: resumenData.reservasEfectivo,
        reservas_transferencia: resumenData.reservasTransferencia,
        reservas_datafono: resumenData.reservasDatafono,
        reservas_web: resumenData.reservasWeb,
        egreso_proveedor: resumenData.proveedor,
        egreso_empleado: resumenData.empleados,
        egreso_otros: resumenData.otros,
        egreso_total: totales.totalEgresos,
        creditos: resumenData.credito,
        sub_total: cierreData.subTotal,
        cuadre_manual: parseFloat(cierreData.cuadre),  // AJUSTE 1: Asegurar que sea número
        descuadre: diferencia !== 0 ? 1 : 0,
        arqueo: arqueoId
      };

      // Guardar el cierre en la base de datos
      await apiRequest('/arqueo-cierre', {
        method: 'POST',
        body: JSON.stringify(datosArqueo),
        headers: { 'Content-Type': 'application/json' }
      });

      // ⚠️ CRÍTICO: Actualizar el número de arqueo en BD ANTES de mostrar mensaje
      const currentArqueo = parseInt(localStorage.getItem('numero_arqueo')) || 1;
      const nextArqueo = currentArqueo + 1;
      
      await CierreArqueoService.actualizarNumeroArqueo(nextArqueo);
      
      // ⚠️ CRÍTICO: Actualizar localStorage INMEDIATAMENTE
      localStorage.setItem('numero_arqueo', nextArqueo);

      // ⚠️ CRÍTICO: Notificar a otros usuarios vía SSE ANTES de mostrar mensaje
      await notificarCierreArqueo(currentArqueo, nextArqueo);

      // AJUSTE 2: IMPRIMIR INMEDIATAMENTE - Esto abrirá la ventana de impresión
      // La impresión se ejecuta ANTES del modal, así sale si o si
      try {
        await imprimirConsolidado(arqueoId, parseFloat(cierreData.cuadre));
      } catch (err) {
        console.error('Error al imprimir consolidado:', err);
        // Continuar aunque falle la impresión
      }

      // AJUSTE 2: Mostrar el mensaje DESPUÉS de la impresión
      // Al aceptar, se cierra sesión
      const mensajeBase = `El arqueo ${currentArqueo} ha sido cerrado. Nuevo arqueo: ${nextArqueo}\n\nArqueo anterior: ${currentArqueo}\nNuevo arqueo: ${nextArqueo}\n\nTu sesión se cerrará automáticamente.\n\n¿Continuar?`;
      
      if (diferencia < 0) {
        showActionAlert('warning', `⚠️ CIERRE DE CAJA\n\n${mensajeBase}\n\n⚠️ ATENCIÓN: Falta dinero en caja: ${formatCurrency(Math.abs(diferencia))}\nNo puede haber descuadres. Ten más cuidado con los pagos.`);
      } else if (diferencia > 0) {
        showActionAlert('warning', `⚠️ CIERRE DE CAJA\n\n${mensajeBase}\n\n📊 ATENCIÓN: Sobra dinero en caja: ${formatCurrency(diferencia)}\nVerifica que se hayan ingresado todas las ventas correctamente.`);
      } else {
        showActionAlert('success', `✅ CIERRE DE CAJA\n\n${mensajeBase}\n\n✅ ¡FELICITACIONES! CAJA PERFECTA - CUADRE EXACTO\n¡Excelente trabajo!`);
      }

    } catch (error) {
      console.error('Error al guardar cierre:', error);
      showAlert('error', '❌ Error al guardar el cierre de arqueo. Por favor intenta nuevamente.');
      setIsSaving(false);
    } finally {
      setIsSaving(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('es-CO', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const ResumenField = ({ label, value, onChange, type = 'subtract', readOnly = false }) => {
    const isPositive = type === 'add';
    const isNeutral = type === 'neutral';

    return (
      <div>
        <label className="block text-xs font-bold text-gray-600 mb-1 uppercase">
          {label}
        </label>
        <div className="relative">
          <input
            type="number"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            readOnly={readOnly}
            className={`w-full px-2 py-1.5 text-right text-sm font-semibold border-2 rounded-md transition-all pr-7
              ${readOnly ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}
              border-gray-300 focus:border-blue-500 focus:outline-none`}
          />
          {!isNeutral && (
            <div className={`absolute right-1.5 top-1/2 transform -translate-y-1/2 font-bold text-sm
              ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
              {isPositive ? '+' : '−'}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (loadingDesglose) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-600 font-medium">Cargando desglose de ventas...</p>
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
          <p>No tienes permiso para ver cierre de arqueo.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      {alertInfo && (
        alertInfo.isAction ? (
          <AlertWithAction
            type={alertInfo.type}
            message={alertInfo.message}
            onAccept={handleAcceptAndClose}
          />
        ) : (
          <Alert
            type={alertInfo.type}
            message={alertInfo.message}
            onClose={() => setAlertInfo(null)}
          />
        )
      )}

      <div className="flex-1 flex flex-col max-w-[1600px] mx-auto w-full">
        <div className="mb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-600 rounded-lg">
                <Calculator className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-800">Cierre de Arqueo</h1>
            </div>
            {diferencia !== 0 ? (
              diferencia < 0 ? (
                <div className="px-4 py-2 rounded-lg border-2 bg-red-50 border-red-400 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                  <div>
                    <span className="text-sm font-bold text-red-700">⚠️ FALTANTE EN CAJA</span>
                    <p className="text-xs text-red-600">Faltan: ${formatCurrency(Math.abs(diferencia))}</p>
                  </div>
                </div>
              ) : (
                <div className="px-4 py-2 rounded-lg border-2 bg-blue-900 border-blue-700 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-blue-200" />
                  <div>
                    <span className="text-sm font-bold text-blue-100">📊 SOBRANTE EN CAJA</span>
                    <p className="text-xs text-blue-200">No es normal que sobre: ${formatCurrency(diferencia)}</p>
                  </div>
                </div>
              )
            ) : (
              <div className="px-4 py-2 rounded-lg border-2 bg-green-50 border-green-400 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div>
                  <span className="text-sm font-bold text-green-700">✅ CAJA EXACTA</span>
                  <p className="text-xs text-green-600">¡Excelente trabajo! Cuadre perfecto</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 grid grid-cols-3 gap-3 min-h-0">
          <div className="col-span-2 bg-white rounded-lg shadow-md p-4 flex flex-col">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b-2 border-gray-200">
              <h2 className="text-lg font-bold text-gray-800">RESUMEN FINANCIERO</h2>
            </div>

            <div className="flex-1 flex flex-col">
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-bold text-green-700 uppercase flex items-center gap-1">
                    <span className="text-lg">+</span> INGRESOS
                  </h3>
                  <div className="px-3 py-1 bg-green-100 rounded-md border border-green-300">
                    <span className="text-sm font-bold text-green-700">
                      ${formatCurrency(totales.totalIngresos)}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <ResumenField label="Ventas" value={resumenData.ventas} onChange={(val) => handleResumenChange('ventas', val)} type="add" readOnly={true} />
                  <ResumenField label="Ingreso Caja" value={resumenData.ingresoCaja} onChange={(val) => handleResumenChange('ingresoCaja', val)} type="add" readOnly={true} />
                  <ResumenField label="Patio" value={resumenData.patio} onChange={(val) => handleResumenChange('patio', val)} type="add" readOnly={true} />
                  <ResumenField label="Reservas" value={resumenData.reservas} onChange={(val) => handleResumenChange('reservas', val)} type="add" readOnly={true} />
                </div>

                <div className="ml-4 pl-3 border-l-2 border-green-300">
                  <p className="text-xs font-bold text-green-600 mb-1.5 uppercase">Desglose de Ventas:</p>
                  <div className="grid grid-cols-3 gap-2">
                    <ResumenField label="Efectivo" value={resumenData.efectivo} onChange={(val) => handleResumenChange('efectivo', val)} type="neutral" readOnly={true} />
                    <ResumenField label="Nequi" value={resumenData.nequi} onChange={(val) => handleResumenChange('nequi', val)} type="neutral" readOnly={true} />
                    <ResumenField label="Datáfono" value={resumenData.datafono} onChange={(val) => handleResumenChange('datafono', val)} type="neutral" readOnly={true} />
                  </div>
                </div>

                <div className="ml-4 pl-3 border-l-2 border-purple-300 mt-3">
                  <p className="text-xs font-bold text-purple-600 mb-1.5 uppercase">Desglose de Reservas:</p>
                  <div className="grid grid-cols-4 gap-2">
                    <ResumenField label="Efectivo" value={resumenData.reservasEfectivo} onChange={(val) => handleResumenChange('reservasEfectivo', val)} type="neutral" readOnly={true} />
                    <ResumenField label="Transferencia" value={resumenData.reservasTransferencia} onChange={(val) => handleResumenChange('reservasTransferencia', val)} type="neutral" readOnly={true} />
                    <ResumenField label="Datáfono" value={resumenData.reservasDatafono} onChange={(val) => handleResumenChange('reservasDatafono', val)} type="neutral" readOnly={true} />
                    <ResumenField label="Web" value={resumenData.reservasWeb} onChange={(val) => handleResumenChange('reservasWeb', val)} type="neutral" readOnly={true} />
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-bold text-red-700 uppercase flex items-center gap-1">
                    <span className="text-lg">−</span> EGRESOS
                  </h3>
                  <div className="px-3 py-1 bg-red-100 rounded-md border border-red-300">
                    <span className="text-sm font-bold text-red-700">
                      ${formatCurrency(totales.totalEgresos)}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <ResumenField label="Proveedor" value={resumenData.proveedor} onChange={(val) => handleResumenChange('proveedor', val)} type="subtract" readOnly={true} />
                  <ResumenField label="Empleados" value={resumenData.empleados} onChange={(val) => handleResumenChange('empleados', val)} type="subtract" readOnly={true} />
                  <ResumenField label="Otros" value={resumenData.otros} onChange={(val) => handleResumenChange('otros', val)} type="subtract" readOnly={true} />
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-blue-700 uppercase mb-2 flex items-center gap-1">
                  <span className="text-lg">≈</span> CRÉDITO (No afecta caja)
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <ResumenField label="Crédito" value={resumenData.credito} onChange={(val) => handleResumenChange('credito', val)} type="neutral" readOnly={true} />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-4 flex flex-col">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b-2 border-gray-200">
              <Lock className="w-4 h-4 text-blue-600" />
              <h2 className="text-lg font-bold text-gray-800">CIERRE DE CAJA</h2>
            </div>

            <div className="flex-1 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-3 rounded-lg border-2 border-blue-300">
                  <label className="block text-xs font-bold text-blue-800 mb-1">SUB TOTAL</label>
                  <div className="text-2xl font-bold text-blue-700">${formatCurrency(cierreData.subTotal)}</div>
                </div>

                <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-3 rounded-lg border-2 border-emerald-300">
                  <label className="block text-xs font-bold text-emerald-800 mb-1">CAJA INICIAL</label>
                  <div className="text-2xl font-bold text-emerald-700">${formatCurrency(cierreData.cajaHoy)}</div>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">CUADRE MANUAL</label>
                  <input
                    type="number"
                    value={cierreData.cuadre}
                    onChange={(e) => handleCuadreChange(e.target.value)}
                    placeholder="Ingrese el monto"
                    className="w-full px-3 py-2 text-2xl font-bold border-2 border-gray-300 rounded-lg focus:border-purple-500 focus:outline-none text-right"
                  />
                </div>

                <div className="col-span-2 bg-gradient-to-br from-slate-800 to-slate-900 p-4 rounded-lg">
                  <label className="block text-xs font-bold text-slate-300 mb-1">TOTAL CAJA FINAL</label>
                  <div className="text-3xl font-bold text-white">${formatCurrency(Math.abs(cierreData.totalCaja))}</div>
                  {(cierreData.cuadre !== '' && parseFloat(cierreData.cuadre) > 0) && (
                    diferencia !== 0 ? (
                      <div className={`mt-1 text-xs font-semibold ${diferencia < 0 ? 'text-red-300' : 'text-blue-300'}`}>
                        {diferencia < 0 ? '⚠️ FALTA' : '📊 SOBRA'} ${formatCurrency(Math.abs(diferencia))}
                      </div>
                    ) : (
                      <div className="mt-1 text-xs font-semibold text-green-300">
                        ✅ EXACTO - ¡Perfecto!
                      </div>
                    )
                  )}
                </div>
              </div>

              <div className={`p-3 rounded-lg border-2 ${cierreData.usarComoDefinitivo ? 'bg-green-50 border-green-400' : 'bg-amber-50 border-amber-400'}`}>
                <div className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    id="usarDefinitivo"
                    checked={cierreData.usarComoDefinitivo}
                    onChange={(e) => setCierreData({...cierreData, usarComoDefinitivo: e.target.checked})}
                    className="mt-0.5 w-4 h-4 cursor-pointer accent-green-600"
                  />
                  <label htmlFor="usarDefinitivo" className="cursor-pointer">
                    <p className="text-xs font-bold text-gray-800 flex items-center gap-1">
                      {cierreData.usarComoDefinitivo && <CheckCircle className="w-4 h-4 text-green-600" />}
                      Confirmar cierre definitivo
                    </p>
                    <p className="text-xs text-gray-600 mt-0.5">
                      Este arqueo será el cierre oficial del día.
                    </p>
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                {puedeEditar && (
                  <button
                    onClick={handleGuardar}
                    disabled={!cierreData.usarComoDefinitivo || isSaving}
                    className={`w-full py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                      cierreData.usarComoDefinitivo && !isSaving
                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-md'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <Save className="w-5 h-5" />
                    {isSaving ? '⏳ GUARDANDO...' : 'GUARDAR CIERRE'}
                  </button>
                )}

                <button
                  onClick={() => window.history.back()}
                  className="w-full py-3 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  <X className="w-5 h-5" />
                  CANCELAR
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes slide-in {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default CierreArqueo;