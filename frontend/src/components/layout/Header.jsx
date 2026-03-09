import React, { useState } from 'react';
import { Home, Menu, LogOut } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import ConfirmDialog from '../common/ConfirmDialog';

const Header = () => {
  const { leftMenuOpen, setLeftMenuOpen, logout, currentUser } = useAppContext();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const empresa = JSON.parse(localStorage.getItem('empresa') || '{}');
  const nombreEmpresa = empresa?.nombre || 'EMPRESA';

  const getCurrentDateTime = () => {
    const now = new Date();
    const date = now.toLocaleDateString('es-CO');
    const time = now.toLocaleTimeString('es-CO');
    return { date, time };
  };

  const { date, time } = getCurrentDateTime();

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    setShowLogoutConfirm(false);
    logout();
  };

  return (
    <>
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-2 sm:p-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            onClick={() => setLeftMenuOpen(!leftMenuOpen)}
            className="p-1.5 sm:p-2 hover:bg-white/20 rounded-lg transition"
          >
            <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <div className="flex items-center gap-2 sm:gap-3">
            <Home className="w-6 h-6 sm:w-8 sm:h-8 hidden sm:block" />
            <div>
              <h1 className="text-sm sm:text-xl font-bold">
                SISTEMA GENERAL DE CAJA - {nombreEmpresa}
              </h1>
              <p className="text-xs sm:text-sm text-blue-100 hidden sm:block">
                Usuario: {currentUser?.name || currentUser?.email || 'N/A'}
              </p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs sm:text-sm">{date}</p>
            <p className="text-xs text-blue-100">{time}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 sm:p-2 hover:bg-white/20 rounded-lg transition"
            title="Cerrar Sesión"
          >
            <LogOut className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </div>

      {/* Modal de confirmación de cierre de sesión */}
      <ConfirmDialog
        isOpen={showLogoutConfirm}
        type="warning"
        message="¿Estás seguro de que deseas cerrar sesión?"
        confirmText="Cerrar Sesión"
        cancelText="Cancelar"
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </>
  );
};

export default Header;