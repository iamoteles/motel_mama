import React from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import { ConfigProvider } from './context/ConfigContext';
import { ArqueoProvider } from './context/ArqueoContext';
import MainLayout from './components/layout/MainLayout';
import LoginPage from './components/auth/LoginPage';
import { useArqueoEvents } from './hooks/useArqueoEvents';

const AppContent = () => {
  const { isLoggedIn } = useAppContext();
  
  // 🔥 Activar eventos SSE de cierre de arqueo (solo escucha si está conectado)
  useArqueoEvents();
  
  return isLoggedIn ? <MainLayout /> : <LoginPage />;
};

const App = () => {
  return (
    <ArqueoProvider>
      <ConfigProvider>
        <AppProvider>
          <AppContent />
        </AppProvider>
      </ConfigProvider>
    </ArqueoProvider>
  );
};

export default App;