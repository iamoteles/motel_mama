import React, { createContext, useContext, useState, useEffect } from 'react';
import AuthService from '../services/AuthService';
import useTokenRefresh from '../hooks/useTokenRefresh';

const AppContext = createContext();

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
};

export const AppProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [leftMenuOpen, setLeftMenuOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  //const [currentPage, setCurrentPage] = useState('habitaciones');
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [cleanupTimeMinutes, setCleanupTimeMinutes] = useState(8);
  const [recargarVentas, setRecargarVentas] = useState(() => () => {});
  const [userPermisos, setUserPermisos] = useState({});  // ← no null, no undefined
  const [currentPage, setCurrentPage] = useState(() => {
    return localStorage.getItem('initialPage') || 'habitaciones';
  });
  
  const [rooms, setRooms] = useState([
    { id: 1, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 2, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 3, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 4, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 5, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 6, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 7, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 8, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 9, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 10, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 11, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 12, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 13, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 14, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 15, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 16, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 17, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 18, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 19, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
    { id: 20, status: 'available', time: null, entryTime: null, exitTime: null, duration: 0, invoice: null, products: [] },
  ]);

  const [sales, setSales] = useState([]);
  const [totalSales, setTotalSales] = useState(0);

  // Verificar sesión al cargar la aplicación (al refrescar página)
useEffect(() => {
  const checkAuth = async () => {
    if (AuthService.isAuthenticated()) {
      try {
        // ← NUEVO: Llamar al backend para obtener permisos frescos
        const result = await AuthService.getMe();
        
        if (result.success && result.user) {
          const user = result.user;
          setCurrentUser(user);
          setIsLoggedIn(true);
          
          // Parsear permisos (mismo código que en LoginPage)
          const permisosMap = user.permisos.reduce((acc, p) => {
            try {
              acc[p.modulo] = JSON.parse(p.acciones);
            } catch {
              acc[p.modulo] = [];
            }
            return acc;
          }, {});
          setUserPermisos(permisosMap);
          
          // Orden jerárquico de módulos navegables (mismo orden que LoginPage)
          const ordenModulos = [
            'dashboard',
            'habitaciones',
            'patio', 'sacar_stock',
            'tipo_reserva',
            'caja_menor', 'cerrar_arqueo', 'gastos',
            'empleados', 'productos', 'proveedores', 'tipo-habitacion', 'habitacion', 'tipo-gasto', 'regimen',
            'reporte_gastos', 'reporte_arqueo', 'reporte_historialh', 'reporte_vproductos', 'reporte_entradas_habitaciones', 'reporte_entradas_mensual',
            'usuarios', 'perfiles', 'reportes_programado',
            'limpiar-hab', 'empresa'
          ];
          
          // Verificar si la página guardada sigue siendo válida
          const savedPage = localStorage.getItem('initialPage');
          const tienePermisoSaved = savedPage && permisosMap[savedPage]?.includes('listar');
          
          if (!tienePermisoSaved) {
            // Buscar primera página permitida según orden jerárquico
            const primera = ordenModulos.find(mod => 
              permisosMap[mod]?.includes('listar')
            );
            if (primera) {
              setCurrentPage(primera);
              localStorage.setItem('initialPage', primera);
            }
          }
        } else {
          // Token inválido, cerrar sesión
          console.error('Token inválido al recuperar sesión:', result.error);
          logout();
        }
      } catch (error) {
        console.error('Error al recuperar sesión:', error);
        logout();
      }
    }
  };

  checkAuth();
}, []); // ← Solo al montar el componente

  useEffect(() => {
    if (!userPermisos || typeof userPermisos !== 'object') return;

    const tieneHabitaciones = Array.isArray(userPermisos['habitaciones']) && userPermisos['habitaciones'].includes('listar');

    if (!tieneHabitaciones) {
      // Orden jerárquico de módulos navegables
      const ordenModulos = [
        'dasboard',
        'habitaciones',
        'patio', 'sacar_stock',
        'tipo_reserva', 'reservar',
        'caja_menor', 'cerrar_arqueo', 'gastos',
        'empleados', 'productos', 'proveedores', 'tipo-habitacion', 'habitacion', 'tipo-gasto', 'regimen',
        'reporte_gastos', 'reporte_arqueo', 'reporte_historialh', 'reporte_vproductos', 'reporte_entradas_habitaciones', 'reporte_entradas_mensual',
        'usuarios', 'perfiles', 'reportes_programado',
        'limpiar-hab', 'empresa'
      ];
      
      const primera = ordenModulos.find(mod => {
        const acc = userPermisos[mod];
        return Array.isArray(acc) && acc.includes('listar');
      });
      if (primera) setCurrentPage(primera);
    }
  }, [userPermisos]);

  // Hook para refrescar tokens automáticamente
  useTokenRefresh(isLoggedIn);

  // Función para cerrar sesión
  const logout = () => {
    AuthService.logout();
    setIsLoggedIn(false);
    setCurrentUser(null);
    setUserPermisos({});
    setCurrentPage('habitaciones'); // ← AGREGAR: Resetear a página por defecto
    localStorage.removeItem('initialPage');
    // Limpiar datos de la sesión
    setRooms(rooms.map(r => ({
      ...r,
      status: 'available',
      time: null,
      entryTime: null,
      exitTime: null,
      duration: 0,
      invoice: null,
      products: []
    })));
    setSales([]);
    setTotalSales(0);
  };

  const value = {
  isLoggedIn,
  setIsLoggedIn,
  currentUser,
  setCurrentUser,
  leftMenuOpen,
  setLeftMenuOpen,
  rightPanelOpen,
  setRightPanelOpen,
  currentPage,
  setCurrentPage,
  rooms,
  setRooms,
  sales,
  setSales,
  totalSales,
  setTotalSales,
  selectedRoom,
  setSelectedRoom,
  showRoomModal,
  setShowRoomModal,
  cleanupTimeMinutes,
  setCleanupTimeMinutes,
  recargarVentas,
  setRecargarVentas,
  userPermisos,
  setUserPermisos,
  logout
};

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};