import React from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';
import RoomsGrid from '../rooms/RoomsGrid';
import SalesPanel from '../sales/SalesPanel';
import RoomModal from '../rooms/RoomModal';
import PatioSales from '../patio/PatioSales';
import AlimentarProductosList from '../alimentarProductos/AlimentarProductosList';
import ProveedoresList from '../proveedores/ProveedoresList';
import TipoHabitacionList from '../tipoHabitacion/TipoHabitacionList';
import EmpleadosList from '../empleados/EmpleadosList';
import ProductosList from '../productos/ProductosList';
import HabitacionList from '../habitacion/HabitacionList';
import TipoGastoList from '../tipoGasto/TipoGastoList';
import RegimenList from '../regimen/RegimenList';
import UsuarioList from '../usuarios/UsuarioList';
import PerfilList from '../perfiles/PerfilList';
import ReportesProgramadosList from '../reportesProgramados/ReportesProgramadosList';
import ReporteGastosOtros from '../reportes/ReporteGastosOtros';
import ReporteArqueos from '../reportes/ReporteArqueos';
import ReporteHistorialHabitaciones from '../reportes/ReporteHistorialHabitaciones';
import ReporteVentaProductos from '../reportes/ReporteVentaProductos';
import ReporteEntradasHabitaciones from '../reportes/ReporteEntradasHabitaciones';
import ReporteEntradasMensual from '../reportes/ReporteEntradasMensual';
import Dashboard from '../reportes/Dashboard';
import ConfigurationList from '../Configuration';
import EmpresaConfig from '../empresa/EmpresaConfig';
import { useAppContext } from '../../context/AppContext';
import GastosDiarios from '../gastosDiarios/GastosDiarios';
import CajaMenorList from '../cajaMenor/CajaMenorList';
import CierreArqueo from '../arqueo/CierreArqueo';
import TipoHabtacionReservaList from '../tipoHabitacionReserva/TipoHabitacionReservaList';
import ReservasList from '../reservas/ReservasList';

const MainLayout = () => {
  const { currentPage, userPermisos } = useAppContext();

  const renderContent = () => {
    switch (currentPage) {
      case 'habitaciones':
        return (
          <>
            <div className="flex-1 overflow-hidden p-3 sm:p-6">
              <RoomsGrid />
            </div>
            <SalesPanel />
          </>
        );
      case 'patio':
        return (
          <div className="flex-1 overflow-hidden">
            <PatioSales />
          </div>
        );
      case 'sacar_stock':
        return (
          <div className="flex-1 overflow-hidden">
            <AlimentarProductosList />
          </div>
        );
      case 'tipo_reserva':
        return (
          <div className="flex-1 overflow-hidden">
            <TipoHabtacionReservaList />
          </div>
        );
      case 'reservar':
        return (
          <div className="flex-1 overflow-hidden">
            <ReservasList />
          </div>
        );  
      case 'proveedores':
        return (
          <div className="flex-1 overflow-hidden">
            <ProveedoresList />
          </div>
        );
      case 'empleados':
        return (
          <div className="flex-1 overflow-hidden">
            <EmpleadosList />
          </div>
        );
      case 'productos':
        return (
          <div className="flex-1 overflow-hidden">
            <ProductosList />
          </div>
        );
      case 'tipo-habitacion':
        return (
          <div className="flex-1 overflow-hidden">
            <TipoHabitacionList />
          </div>
        );
      case 'habitacion':
        return (
          <div className="flex-1 overflow-hidden">
            <HabitacionList />
          </div>
        );
      case 'tipo-gasto':
        return (
          <div className="flex-1 overflow-hidden">
            <TipoGastoList />
          </div>
        );
      case 'regimen':
        return (
          <div className="flex-1 overflow-hidden">
            <RegimenList />
          </div>
        );
      case 'gastos':
        return (
          <div className="flex-1 overflow-hidden">
            <GastosDiarios />
          </div>
        );
      case 'caja_menor':
        return (
          <div className="flex-1 overflow-hidden">
            <CajaMenorList />
          </div>
        );
      case 'cerrar_arqueo':
        return (
          <div className="flex-1 overflow-hidden">
            <CierreArqueo />
          </div>
        );
      case 'reporte_gastos':
        return (
          <div className="flex-1 overflow-hidden">
            <ReporteGastosOtros />
          </div>
        );
      case 'reporte_arqueo':
        return (
          <div className="flex-1 overflow-hidden">
            <ReporteArqueos />
          </div>
        );
      case 'reporte_historialh':
        return (
          <div className="flex-1 overflow-hidden">
            <ReporteHistorialHabitaciones />
          </div>
        );
      case 'reporte_vproductos':
        return (
          <div className="flex-1 overflow-hidden">
            <ReporteVentaProductos />
          </div>
        );
      case 'reporte_entradas_habitaciones':
        return (
          <div className="flex-1 overflow-hidden">
            <ReporteEntradasHabitaciones />
          </div>
        );
      case 'reporte_entradas_mensual':
        return (
          <div className="flex-1 overflow-hidden">
            <ReporteEntradasMensual />
          </div>
        );
      case 'dashboard':
        return (
          <div className="flex-1 overflow-hidden">
            <Dashboard />
          </div>
        );  
      case 'usuarios':
        return (
          <div className="flex-1 overflow-hidden">
            <UsuarioList />
          </div>
        );
      case 'perfiles':
        return (
          <div className="flex-1 overflow-hidden">
            <PerfilList />
          </div>
        );
      case 'reportes_programado':
        return (
          <div className="flex-1 overflow-hidden">
            <ReportesProgramadosList />
          </div>
        );
      case 'limpiar-hab':
        return (
          <div className="flex-1 overflow-hidden">
            <ConfigurationList />
          </div>
        );
      case 'empresa':
        return (
          <div className="flex-1 overflow-hidden">
            <EmpresaConfig />
          </div>
        );
      // --- BLOQUEO POR PERMISOS ---
      const acciones = userPermisos[currentPage] || [];
      if (!acciones.includes("listar")) {
        return (
          <div className="flex-1 overflow-hidden p-6">
            <h2 className="text-2xl font-bold text-red-600">Acceso denegado</h2>
            <p className="text-gray-600 mt-2">No tienes permiso para ver esta sección.</p>
          </div>
        );
      }
      // -----------------------------
      default:
        return (
          <div className="flex-1 overflow-hidden p-6">
            <h2 className="text-2xl font-bold">Sección en desarrollo</h2>
          </div>
        );
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <Header />
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar />
        {renderContent()}
      </div>
      <Footer />
      <RoomModal />
    </div>
  );
};

export default MainLayout;