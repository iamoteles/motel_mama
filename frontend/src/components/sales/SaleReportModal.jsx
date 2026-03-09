import React, { useState, useEffect, useRef } from 'react';
import { X, Printer } from 'lucide-react';
import VentaService from '../../services/VentaService';

const SaleReportModal = ({ isOpen, onClose, saleId }) => {
  const [saleData, setSaleData] = useState(null);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const printRef = useRef();
  const hasFetchedRef = useRef(false);
  const currentSaleIdRef = useRef(null);

  useEffect(() => {
    if (isOpen && saleId && (currentSaleIdRef.current !== saleId || !hasFetchedRef.current)) {
      currentSaleIdRef.current = saleId;
      hasFetchedRef.current = true;
      fetchSaleDetails();
    }
    
    if (!isOpen) {
      hasFetchedRef.current = false;
      currentSaleIdRef.current = null;
      setSaleData(null);
      setProductos([]);
    }
  }, [isOpen, saleId]);

  const fetchSaleDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const resultado = await VentaService.getVentaDetalle(saleId);
      
      if (resultado.success && resultado.data) {
        setSaleData(resultado.data.venta);
        setProductos(resultado.data.productos || []);
      } else {
        setError(resultado.error || 'Error al cargar los datos');
      }
    } catch (err) {
      console.error('Error:', err);
      setError('Error al cargar la factura');
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'NaN/NaN/NaN NaN:NaN:NaN';
    try {
      const date = new Date(dateString);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
    } catch {
      return 'NaN/NaN/NaN NaN:NaN:NaN';
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'NaN:NaN:NaN';
    if (typeof timeString === 'string' && timeString.includes(':')) {
      return timeString;
    }
    try {
      const date = new Date(timeString);
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      return `${hours}:${minutes}:${seconds}`;
    } catch {
      return 'NaN:NaN:NaN';
    }
  };

  const subtotalProductos = productos.reduce((sum, p) => sum + (p.subtotal || 0), 0);
  const totalCantidadProductos = productos.reduce((sum, p) => sum + (p.quantity || 0), 0);

  const generatePrintContent = () => {
    if (!saleData) return '';
    
    return `
      <div class="invoice-header">
        <div class="invoice-title">FACTURA DE VENTA</div>
        <div class="invoice-info">No: ${saleData.invoice || 'N/A'}</div>
        <div class="invoice-info">Hora Impresión: ${formatDateTime(new Date())}</div>
        <div class="invoice-info">Habitación: ${saleData.habitacion || 'N/A'}</div>
      </div>

      <div class="separator"></div>

      <div>
        <div class="time-header">
          <span>Entró</span>
          <span>Salió</span>
        </div>
        <div class="time-row">
          <span class="time-value">${formatTime(saleData.entryTime)}</span>
          <span class="time-value">${formatTime(saleData.exitTime)}</span>
        </div>
        <div class="time-row">
          <span class="time-label">Time:</span>
          <span class="time-value">${saleData.duration || 0}</span>
        </div>
        <div class="time-row">
          <span class="time-label">Valor:</span>
          <span class="time-value">$${(saleData.hourlyRate || 0).toLocaleString()}</span>
        </div>
      </div>

      <div class="separator"></div>

      <div>
        <div class="products-header">
          <span style="flex: 1">Descripción</span>
          <span style="width: 50px; text-align: center">Cant</span>
          <span style="width: 80px; text-align: right">Total</span>
        </div>
        
        ${productos.length > 0 ? `
          ${productos.map((producto) => `
            <div class="product-item">
              <span class="product-description">${producto.description || 'Sin descripción'}</span>
              <span class="product-quantity">${producto.quantity || 0}</span>
              <span class="product-total">$${(producto.subtotal || 0).toLocaleString()}</span>
            </div>
          `).join('')}
          <div style="border-bottom: 1px dashed #333; margin: 10px 0;"></div>
          
          <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px;">
            <span style="flex: 1"></span>
            <span style="width: 50px; text-align: center; font-weight: bold">${totalCantidadProductos}</span>
            <span style="width: 80px; text-align: right; font-weight: bold">$${subtotalProductos.toLocaleString()}</span>
          </div>
        ` : `
          <div style="text-align: center; color: #666; padding: 10px 0; margin-bottom: 12px;">
            Sin productos adicionales
          </div>
        `}
      </div>

      <div class="separator"></div>

      <div style="display: flex; justify-content: space-between; font-size: 14px; font-weight: bold; margin-bottom: 6px;">
        <span>Total Items: ${productos.length}</span>
        <span style="font-size: 18px;">$${Math.round((saleData.hourlyRate || 0) + subtotalProductos).toLocaleString()}</span>
      </div>
    `;
  };

  const handlePrint = () => {
    const printArea = printRef.current;
    const win = window.open('', '', 'width=320,height=600');
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8"/>
          <title>Factura ${saleData?.invoice || ''}</title>
          <style>
            @media print {
              @page { 
                size: 80mm auto;
                margin: 0;
              }
              body {
                margin: 0;
                padding: 0;
              }
            }
            
            * { 
              margin: 0; 
              padding: 0; 
              box-sizing: border-box; 
            }
            
            body { 
              font-family: Arial, sans-serif; 
              font-size: 14px;
              width: 80mm;
              padding: 12px 8px;
              line-height: 1.6;
              background: white;
            }
            
            .separator { 
              border-bottom: 1px dashed #333;
              margin: 12px 0;
            }
            
            .invoice-header {
              text-align: center;
              margin-bottom: 15px;
              padding-bottom: 8px;
              border-bottom: 2px solid #000;
            }
            
            .invoice-title {
              font-size: 16px;
              font-weight: bold;
              margin-bottom: 4px;
            }
            
            .invoice-info {
              font-size: 12px;
              margin: 3px 0;
            }
            
            .time-header {
              display: flex;
              justify-content: space-between;
              font-weight: bold;
              margin-bottom: 6px;
              font-size: 13px;
            }
            
            .time-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 6px;
              font-size: 13px;
            }
            
            .time-value {
              font-weight: bold;
            }
            
            .products-header {
              display: flex;
              justify-content: space-between;
              font-weight: bold;
              margin-bottom: 8px;
              font-size: 13px;
              border-bottom: 2px solid #000;
              padding-bottom: 6px;
            }
            
            .product-item {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 8px;
              font-size: 13px;
            }
            
            .product-description {
              flex: 1;
              text-align: left;
            }
            
            .product-quantity {
              width: 50px;
              text-align: center;
            }
            
            .product-total {
              width: 80px;
              text-align: right;
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          ${generatePrintContent()}
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); win.close(); }, 250);
  };

  if (!isOpen) return null;

  const habitacion = saleData?.habitacion || 'N/A';
  const entryTime = saleData?.entryTime;
  const exitTime = saleData?.exitTime;
  const duration = saleData?.duration || 0;
  const hourlyRate = saleData?.hourlyRate || 0;
  const subtotal = hourlyRate + subtotalProductos;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md flex flex-col max-h-[90vh]">
        
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-4 flex items-center justify-between rounded-t-xl flex-shrink-0">
          <h2 className="text-lg font-bold text-white">Factura de Venta</h2>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-gray-600">Cargando factura...</p>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-red-600">{error}</p>
              <button 
                onClick={fetchSaleDetails}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Reintentar
              </button>
            </div>
          ) : saleData ? (
            <div ref={printRef} className="bg-white p-5 rounded shadow-sm" style={{ fontFamily: 'Arial, sans-serif', fontSize: '14px', lineHeight: '1.5' }}>
              
              <div style={{ marginBottom: '12px' }}>
                <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Factura de Venta No:</div>
                <div style={{ marginBottom: '2px' }}>Hora Impresión: {formatDateTime(new Date())}</div>
                <div>Habitación: {habitacion}</div>
              </div>

              <div style={{ borderBottom: '1px dashed #333', margin: '12px 0' }}></div>

              <div style={{ marginBottom: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 'bold' }}>Entró</span>
                  <span style={{ fontWeight: 'bold' }}>Salió</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span>{formatTime(entryTime)}</span>
                  <span>{formatTime(exitTime)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                  <span>Time</span>
                  <span>{duration}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Valor</span>
                  <span style={{ fontWeight: 'bold' }}>${hourlyRate.toLocaleString()}</span>
                </div>
              </div>

              <div style={{ borderBottom: '1px dashed #333', margin: '12px 0' }}></div>

              <div style={{ marginBottom: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', marginBottom: '6px' }}>
                  <span style={{ flex: 1 }}>Descripción</span>
                  <span style={{ width: '50px', textAlign: 'center' }}>Cant</span>
                  <span style={{ width: '80px', textAlign: 'right' }}>Total</span>
                </div>
                <div style={{ borderBottom: '1px solid #000', marginBottom: '8px' }}></div>
              </div>

              {productos.length > 0 ? (
                <div style={{ marginBottom: '12px' }}>
                  {productos.map((producto, index) => (
                    <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ flex: 1, fontSize: '13px' }}>{producto.description || 'Sin descripción'}</span>
                      <span style={{ width: '50px', textAlign: 'center' }}>{producto.quantity || 0}</span>
                      <span style={{ width: '80px', textAlign: 'right', fontWeight: 'bold' }}>${(producto.subtotal || 0).toLocaleString()}</span>
                    </div>
                  ))}
                  <div style={{ borderBottom: '1px dashed #333', margin: '10px 0' }}></div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '13px' }}>
                    <span style={{ flex: 1 }}></span>
                    <span style={{ width: '50px', textAlign: 'center', fontWeight: 'bold' }}>
                      {totalCantidadProductos}
                    </span>
                    <span style={{ width: '80px', textAlign: 'right', fontWeight: 'bold' }}>
                      ${subtotalProductos.toLocaleString()}
                    </span>
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', color: '#666', marginBottom: '12px', padding: '10px 0' }}>
                  Sin productos adicionales
                </div>
              )}

              <div style={{ borderBottom: '1px dashed #333', margin: '12px 0' }}></div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 'bold', marginBottom: '6px' }}>
                <span>Total Items: {productos.length}</span>
                <span style={{ fontSize: '18px' }}>${Math.round(subtotal).toLocaleString()}</span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="bg-gray-50 p-4 flex gap-3 justify-end border-t rounded-b-xl flex-shrink-0">
          <button
            onClick={handlePrint}
            disabled={loading || error || !saleData}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors shadow-sm disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <Printer className="w-4 h-4" />
            Imprimir
          </button>
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-5 py-2.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 font-semibold transition-colors shadow-sm"
          >
            <X className="w-4 h-4" />
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default SaleReportModal;