import React from 'react';
import { Home, Users, Package, FileText, Settings, Menu, X, ShoppingCart, CreditCard,
         Utensils, BookOpen, Truck, Eraser, DoorOpen, DollarSign, BadgeDollarSign,
         Circle, ArrowLeftRight, Shield, Tag, Receipt, User, LayoutDashboard } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';

const Sidebar = () => {
  const { leftMenuOpen, currentPage, setCurrentPage, setLeftMenuOpen, userPermisos } = useAppContext();
  const [movimientoOpen, setMovimientoOpen] = React.useState(false);
  const [reservasOpen, setReservasOpen] = React.useState(false);
  const [cajaOpen, setCajaOpen] = React.useState(false);
  const [reportesOpen, setReportesOpen] = React.useState(false);
  const [infoGeneralOpen, setInfoGeneralOpen] = React.useState(false);
  const [adminOpen, setAdminOpen] = React.useState(false);
  const [configuracionOpen, setConfiguracionOpen] = React.useState(false);

  const menuItems = [
    { id: 'dashboard', icon: LayoutDashboard , label: 'Dashboard', type: 'single' },
    { id: 'habitaciones', icon: Home, label: 'Habitaciones', type: 'single' },
    {
      id: 'movimiento',
      icon: ShoppingCart,
      label: 'Movimiento',
      type: 'dropdown',
      submenu: [
        { id: 'patio', icon: Utensils, label: 'Patio' },
        { id: 'sacar_stock', icon: ArrowLeftRight, label: 'Sacar stock' },
      ]
    },
    {
      id: 'reservas',
      icon: ShoppingCart,
      label: 'Reservas',
      type: 'dropdown',
      submenu: [
        { id: 'tipo_reserva', icon: Utensils, label: 'Precio reserva' },
        { id: 'reservar', icon: Utensils, label: 'reservar' },
      ]
    },
    {
      id: 'caja',
      icon: DollarSign,
      label: 'Caja',
      type: 'dropdown',
      submenu: [
        { id: 'gastos', icon: CreditCard, label: 'Gastos' },
        { id: 'caja_menor', icon: DollarSign, label: 'Caja Menor' },
        { id: 'cerrar_arqueo', icon: BadgeDollarSign, label: 'Cierre arqueo' },
      ]
    },
    { id: 'reportes',
      icon: FileText,
      label: 'Reportes',
      type: 'dropdown',
      submenu: [
        { id: 'reporte_gastos', icon: CreditCard, label: 'Otros Gastos' },
        { id: 'reporte_arqueo', icon: CreditCard, label: 'Arqueo' },
        { id: 'reporte_historialh', icon: CreditCard, label: 'Historial habitación' },
        { id: 'reporte_vproductos', icon: CreditCard, label: 'Ventas productos' },
        { id: 'reporte_entradas_habitaciones', icon: CreditCard, label: 'Entradas habitaciones' },
        { id: 'reporte_entradas_mensual', icon: CreditCard, label: 'Entradas hab mensual' },
      ] 
    },
    {
      id: 'informacion-general',
      icon: BookOpen,
      label: 'Información Gnral',
      type: 'dropdown',
      submenu: [
        { id: 'empleados', icon: Users, label: 'Empleados' },
        { id: 'productos', icon: Package, label: 'Productos' },
        { id: 'proveedores', icon: Truck, label: 'Proveedores' },
        { id: 'tipo-habitacion', icon: DoorOpen, label: 'Tipo Hab' },
        { id: 'habitacion', icon: Home, label: 'Habitación' },
        { id: 'tipo-gasto', icon: Receipt, label: 'Tipo Gasto' },
        { id: 'regimen', icon: BookOpen, label: 'Régimen' },
      ]
    },
    {
      id: 'admin',
      icon: Shield,
      label: 'Administración',
      type: 'dropdown',
      submenu: [
        { id: 'usuarios', icon: User, label: 'Usuarios' },
        { id: 'perfiles', icon: Circle, label: 'Perfiles' },
        { id: 'reportes_programado', icon: Circle, label: 'Rpts programado' },
      ]
    },
    {
      id: 'configuracion',
      icon: Settings,
      label: 'Configuración',
      type: 'dropdown',
      submenu: [
        { id: 'limpiar-hab', icon: Eraser, label: 'Config Habitación' },
        { id: 'empresa', icon: Settings, label: 'Empresa' },
      ]
    },
  ];

  const handleMenuClick = (item) => {
    if (item.type === 'dropdown') {
      if (item.id === 'movimiento') {
        setMovimientoOpen(!movimientoOpen);
        setInfoGeneralOpen(false);
        setConfiguracionOpen(false);
        setAdminOpen(false);
        setCajaOpen(false);
        setReportesOpen(false);
        setReservasOpen(false);
      } if (item.id === 'reservas') {
        setReservasOpen(!reservasOpen);
        setInfoGeneralOpen(false);
        setConfiguracionOpen(false);
        setAdminOpen(false);
        setCajaOpen(false);
        setReportesOpen(false);
        setMovimientoOpen(false);
      } else if (item.id === 'caja') {
        setCajaOpen(!cajaOpen);
        setMovimientoOpen(false);
        setConfiguracionOpen(false);
        setAdminOpen(false);
        setInfoGeneralOpen(false);
        setReportesOpen(false);
        setReservasOpen(false);
      } else if (item.id === 'reportes') {
        setReportesOpen(!reportesOpen);
        setMovimientoOpen(false);
        setConfiguracionOpen(false);
        setCajaOpen(false);
        setAdminOpen(false);
        setInfoGeneralOpen(false);
        setReservasOpen(false);
      } else if (item.id === 'informacion-general') {
        setInfoGeneralOpen(!infoGeneralOpen);
        setMovimientoOpen(false);
        setConfiguracionOpen(false);
        setCajaOpen(false);
        setAdminOpen(false);
        setReportesOpen(false);
        setReservasOpen(false);
      } else if (item.id === 'admin') {
        setAdminOpen(!adminOpen);
        setMovimientoOpen(false);
        setConfiguracionOpen(false);
        setInfoGeneralOpen(false);
        setCajaOpen(false);
        setReportesOpen(false);
        setReservasOpen(false);
      } else if (item.id === 'configuracion') {
        setConfiguracionOpen(!configuracionOpen);
        setMovimientoOpen(false);
        setInfoGeneralOpen(false);
        setCajaOpen(false);
        setAdminOpen(false);
        setReportesOpen(false);
        setReservasOpen(false);
      }
    } else {
      setCurrentPage(item.id);
      if (window.innerWidth < 1024) {
        setLeftMenuOpen(false);
      }
    }
  };

  const handleSubmenuClick = (submenuId) => {
    setCurrentPage(submenuId);
    if (window.innerWidth < 1024) {
      setLeftMenuOpen(false);
    }
  };

  const isDropdownOpen = (itemId) => {
    if (itemId === 'movimiento') return movimientoOpen;
    if (itemId === 'reservas') return reservasOpen;
    if (itemId === 'caja') return cajaOpen;
    if (itemId === 'informacion-general') return infoGeneralOpen;
    if (itemId === 'reportes') return reportesOpen;
    if (itemId === 'admin') return adminOpen;
    if (itemId === 'configuracion') return configuracionOpen;
    return false;
  };

  const puedeListar = (id) => {
    if (!userPermisos) return false; // ← protege si aún no cargó
    const acciones = userPermisos[id] || [];
    return acciones.includes("listar");
  };

  return (
    <>
      {leftMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setLeftMenuOpen(false)}
        ></div>
      )}

      <div
        className={`bg-white shadow-lg transition-all duration-300 fixed lg:relative z-50 h-full ${
          leftMenuOpen ? 'w-64 left-0' : 'w-0 -left-64 lg:left-0 lg:w-0'
        } overflow-hidden`}
      >
        <div className="p-4 h-full overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base sm:text-lg font-bold text-gray-800 flex items-center gap-2">
              <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
              MENÚ PRINCIPAL
            </h2>
            <button
              onClick={() => setLeftMenuOpen(false)}
              className="lg:hidden p-1 hover:bg-gray-100 rounded"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-2">
            {menuItems.filter(item => {
              if (!userPermisos || typeof userPermisos !== 'object') return false;

              if (item.type === 'dropdown') {
                const tiene = item.submenu.some(sub => {
                  const acciones = userPermisos[sub.id] || [];
                  return Array.isArray(acciones) && acciones.includes("listar");
                });
                return tiene;
              }

              const acciones = userPermisos[item.id] || [];
              const tiene = Array.isArray(acciones) && acciones.includes("listar");
              return tiene;
            }).map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              const isOpen = isDropdownOpen(item.id);

              if (item.type === 'dropdown') {
                return (
                  <div key={item.id}>
                    <button
                      onClick={() => handleMenuClick(item)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 sm:px-4 sm:py-3 rounded-lg transition text-sm sm:text-base ${
                        isOpen
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                        {item.label}
                      </div>
                      <span className={`transition-transform text-xs ${isOpen ? 'rotate-180' : ''}`}>
                        ▼
                      </span>
                    </button>

                    {isOpen && (
                      <div className="ml-4 mt-1 space-y-1">
                        {item.submenu
                          .filter(subitem => {
                            const acciones = userPermisos[subitem.id] || [];
                            return Array.isArray(acciones) && acciones.includes("listar");
                          })
                          .map((subitem) => {
                            const SubIcon = subitem.icon;
                            const isSubActive = currentPage === subitem.id;
                            return (
                              <button
                                key={subitem.id}
                                onClick={() => handleSubmenuClick(subitem.id)}
                                className={`w-full flex items-center gap-3 px-3 py-2 sm:px-4 sm:py-2.5 rounded-lg transition text-sm ${
                                  isSubActive
                                    ? 'bg-blue-100 text-blue-700 font-semibold'
                                    : 'text-gray-600 hover:bg-gray-50'
                                }`}
                              >
                                <SubIcon className="w-4 h-4" />
                                {subitem.label}
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={item.id}
                  onClick={() => handleMenuClick(item)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 sm:px-4 sm:py-3 rounded-lg transition text-sm sm:text-base ${
                    isActive
                      ? 'bg-blue-100 text-blue-700 font-semibold'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </>
  );
};

export default Sidebar;