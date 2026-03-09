import React, { useState, useEffect } from 'react';
import { X, Menu } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import SaleReportModal from './SaleReportModal';
import VentaService from '../../services/VentaService';
import { useServerEvents } from '../../hooks/useServerEvents'; // 🆕 Importar SSE

const SalesPanel = () => {
  const {
    rightPanelOpen,
    setRightPanelOpen,
    sales,
    setSales,
    totalSales,
    setTotalSales,
    rooms,
    setRecargarVentas,
  } = useAppContext();

  const [selectedSale, setSelectedSale] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);

  // 🆕 Conectar a SSE
  const { isConnected, addEventListener } = useServerEvents();

  const recargarVentasPorArqueo = async () => {
    const arqueo = localStorage.getItem('numero_arqueo');
    if (!arqueo) return;

    const resultado = await VentaService.getVentasPorArqueo(parseInt(arqueo));
    if (resultado.success) {
      const ventasFormateadas = resultado.data.map(v => ({
        id: v.id,
        room: v.habitacion,
        time: v.exitTime,
        amount: v.total.toLocaleString(),
        numericAmount: v.total,
        entryTime: v.entryTime,
        exitTime: v.exitTime,
        duration: v.duration,
        products: [],
        hourlyRate: v.hourlyRate,
        efectivo: v.efectivo,
        nequi: v.nequi,
        datafono: v.datafono,
        amanecida_activa: v.amanecida_activa,
        invoice: v.invoice,
      }));

      setSales(ventasFormateadas);
      const total = ventasFormateadas.reduce((sum, v) => sum + v.numericAmount, 0);
      setTotalSales(total);
    } else {
      console.error('Error al recargar ventas por arqueo:', resultado.error);
    }
  };

  // 🆕 Escuchar evento de nueva venta vía SSE
  useEffect(() => {
    if (!isConnected) return;

    const cleanupSale = addEventListener('sale:created', (data) => {
      console.log('💰 Nueva venta recibida vía SSE:', data);
      
      // Verificar que la venta sea del arqueo actual
      const arqueoActual = localStorage.getItem('numero_arqueo');
      
      // Agregar la nueva venta a la lista
      const nuevaVenta = {
        id: data.venta.id,
        room: data.venta.habitacion,
        time: data.venta.exitTime,
        amount: data.venta.total.toLocaleString(),
        numericAmount: data.venta.total,
        entryTime: data.venta.entryTime,
        exitTime: data.venta.exitTime,
        duration: data.venta.duration,
        products: [],
        hourlyRate: data.venta.hourlyRate,
        efectivo: data.venta.efectivo,
        nequi: data.venta.nequi,
        datafono: data.venta.datafono,
        amanecida_activa: data.venta.amanecida_activa,
        invoice: data.venta.invoice || null,
      };

      // Actualizar lista de ventas
      setSales(prevSales => {
        // Verificar que no exista ya (evitar duplicados)
        const existe = prevSales.some(v => v.id === nuevaVenta.id);
        if (existe) {
          console.log('ℹ️ Venta ya existe en la lista');
          return prevSales;
        }
        
        // Agregar al inicio de la lista
        const nuevasVentas = [nuevaVenta, ...prevSales];
        
        // Actualizar total
        const nuevoTotal = nuevasVentas.reduce((sum, v) => sum + v.numericAmount, 0);
        setTotalSales(nuevoTotal);
        
        console.log('✅ Venta agregada a la lista en tiempo real');
        return nuevasVentas;
      });
    });

    return cleanupSale;
  }, [isConnected, addEventListener, setSales, setTotalSales]);

  useEffect(() => {
    setRecargarVentas(() => recargarVentasPorArqueo);
  }, [setRecargarVentas]);

  useEffect(() => {
    recargarVentasPorArqueo();
  }, []);

  const handleSaleClick = (sale) => {
    console.log('🎯 Venta seleccionada:', sale);
    setSelectedSale(sale);
    setShowReportModal(true);
  };

  return (
    <>
      {rightPanelOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setRightPanelOpen(false)}
        ></div>
      )}

      <div
        className={`bg-white shadow-lg transition-all duration-300 flex flex-col fixed lg:relative z-50 h-full right-0 ${
          rightPanelOpen ? 'w-72 sm:w-80' : 'w-0 -right-72 lg:right-0 lg:w-0'
        } overflow-hidden`}
      >
        <div className="p-3 sm:p-4 border-b">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-gray-800 flex items-center gap-2">
              Ventas
              
              {/* 🆕 Indicador de conexión SSE */}
              {isConnected && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-green-700 bg-green-100 rounded-full">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                  En vivo
                </span>
              )}
            </h2>
            <button
              onClick={() => setRightPanelOpen(!rightPanelOpen)}
              className="p-1 hover:bg-gray-100 rounded"
              title="Cerrar panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="px-3 sm:px-4 pt-2">
            <div className="grid grid-cols-3 gap-2 text-xs font-semibold text-gray-600 pb-2 border-b">
              <div>Hbta</div>
              <div>Hora</div>
              <div className="text-right">$$$</div>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto px-3 sm:px-4">
            {sales.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-400 text-xs sm:text-sm">
                No hay ventas registradas
              </div>
            ) : (
              sales.map((sale, index) => (
                <button
                  key={sale.id || index}
                  onClick={() => handleSaleClick(sale)}
                  className="w-full grid grid-cols-3 gap-2 text-xs sm:text-sm py-2 border-b border-gray-100 hover:bg-blue-50 transition cursor-pointer text-left"
                  title="Click para ver detalles"
                >
                  <div className="font-semibold text-blue-600">{sale.room}</div>
                  <div className="text-gray-600">{sale.time}</div>
                  <div className="text-right font-semibold">{sale.amount}</div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="p-3 sm:p-4 border-t-2 border-gray-300 bg-gray-50">
          <div className="text-4xl sm:text-5xl font-bold text-red-500 text-center">{sales.length}</div>
          <p className="text-center text-gray-600 text-xs sm:text-sm mt-2">Total Ventas</p>
          <div className="text-xl sm:text-2xl font-bold text-green-600 text-center mt-2">
            ${totalSales.toLocaleString()}
          </div>
        </div>
      </div>

      {!rightPanelOpen && (
        <button
          onClick={() => setRightPanelOpen(true)}
          className="fixed right-0 top-1/2 -translate-y-1/2 bg-blue-600 text-white p-2 sm:p-3 rounded-l-lg shadow-lg hover:bg-blue-700 transition z-50"
          title="Abrir panel de ventas"
        >
          <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      )}

      {showReportModal && selectedSale && (
        <SaleReportModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          saleId={selectedSale.id}
        />
      )}
    </>
  );
};

export default SalesPanel;