import React, { useState } from 'react';
import { Home, Eye, EyeOff, Mail, Lock, Loader2, AlertCircle } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import AuthService from '../../services/AuthService';
import ErrorModal from '../common/ErrorModal';
import EmpresaService from '../../services/EmpresaService';

const LoginPage = () => {
  const { setIsLoggedIn, setCurrentUser, setUserPermisos, setCurrentPage } = useAppContext();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' });

  const validateEmailFormat = (value) => {
    if (!value) {
      setEmailError('');
      return true;
    }

    if (!AuthService.validateEmail(value)) {
      setEmailError('Por favor ingrese un correo electrónico válido');
      return false;
    }

    setEmailError('');
    return true;
  };

  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    if (value) {
      validateEmailFormat(value);
    } else {
      setEmailError('');
    }
  };

  const handleLogin = async () => {
    // Validaciones
    if (!email) {
      setEmailError('El correo electrónico es requerido');
      return;
    }

    if (!validateEmailFormat(email)) {
      return;
    }

    if (!password) {
      setErrorModal({
        isOpen: true,
        message: 'La contraseña es requerida'
      });
      return;
    }

    setIsLoading(true);

    try {
      const result = await AuthService.login(email, password);
      if (result.success) {
        // Buscar arqueo DESPUÉS de guardar tokens
        const numeroArqueo =  await AuthService.buscarArqueo();

        if(numeroArqueo < 0){
          // Limpiar localStorage si no se pudo obtener el arqueo
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          localStorage.removeItem('user_info');
          localStorage.removeItem('initialPage');
          
          throw new Error('No se pudo obtener el arqueo');
        }else{
          // Guardar número de arqueo en localStorage
          localStorage.setItem('numero_arqueo', numeroArqueo);

          // ✅ Guardar datos de empresa en localStorage
          const empresaRes = await EmpresaService.getEmpresa(); // ← ya tienes este service
          if (empresaRes.success) {
            localStorage.setItem('empresa', JSON.stringify(empresaRes.data));
          } else {
            console.warn('No se pudo cargar datos de empresa');
          }

          setCurrentUser(result.user);
          try {
            const permisosMap = result.user.permisos.reduce((acc, p) => {
              try {
                acc[p.modulo] = JSON.parse(p.acciones);
              } catch {
                acc[p.modulo] = [];
              }
              return acc;
            }, {});
            setUserPermisos(permisosMap);
            
            // Orden jerárquico de módulos navegables (según imagen)
            const ordenModulos = [
              'habitaciones',
              'patio', 'sacar_stock',  // Movimiento
              'tipo_reserva', 'reservar', //Reservas
              'caja_menor', 'cerrar_arqueo', 'gastos',  // Caja
              'empleados', 'productos', 'proveedores', 'tipo-habitacion', 'habitacion', 'tipo-gasto', 'regimen',  // Información General
              'reporte_gastos', 'reporte_arqueo', 'reporte_historialh', 'reporte_vproductos', 'reporte_entradas_habitaciones',  // Reportes
              'usuarios', 'perfiles', 'reportes_programado',  // Administración
              'limpiar-hab', 'empresa'  // Configuración
            ];
            
            // Buscar el primer módulo navegable con permiso 'listar'
            const primera = ordenModulos.find(mod => {
              const acc = permisosMap[mod];
              return Array.isArray(acc) && acc.includes('listar');
            });
            
            const paginaInicial = primera || 'habitaciones';
            localStorage.setItem('initialPage', paginaInicial);
            setCurrentPage(paginaInicial);
          } catch (err) {
            setUserPermisos({});
          }
          setIsLoggedIn(true);
        }
        
      } else {
        let errorMessage = 'Credenciales incorrectas. Por favor verifica tu correo y contraseña.';
        
        if (result.status === 401) {
          errorMessage = 'Correo o contraseña incorrectos';
        } else if (result.status === 404) {
          errorMessage = 'Usuario no encontrado';
        } else if (result.status === 500) {
          errorMessage = 'Error del servidor. Por favor intenta más tarde.';
        }

        setErrorModal({
          isOpen: true,
          message: errorMessage
        });
      }
    } catch (error) {
      setErrorModal({
        isOpen: true,
        message: 'Error de conexión. Verifica tu conexión a internet e intenta nuevamente.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !isLoading) {
      handleLogin();
    }
  };

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-purple-900 flex items-center justify-center p-2 sm:p-4">
        <div className="absolute inset-0 bg-black opacity-30"></div>
        
        <div className="relative bg-white rounded-xl sm:rounded-2xl shadow-2xl w-full max-w-md overflow-hidden mx-2">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 sm:p-8 text-white text-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-full mx-auto mb-3 sm:mb-4 flex items-center justify-center">
              <Home className="w-8 h-8 sm:w-10 sm:h-10 text-blue-600" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2">SISTEMA DE MOTEL</h1>
            <p className="text-sm sm:text-base text-blue-100">Gestión y Control de Habitaciones</p>
          </div>
          
          <div className="p-4 sm:p-8">
            <div className="mb-4 sm:mb-6">
              <label className="block text-gray-700 font-semibold mb-2 text-sm sm:text-base">
                Correo Electrónico
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={handleEmailChange}
                  onKeyPress={handleKeyPress}
                  onBlur={() => validateEmailFormat(email)}
                  disabled={isLoading}
                  className={`w-full pl-10 pr-3 py-2 sm:pl-12 sm:pr-4 sm:py-3 border-2 rounded-lg focus:outline-none transition text-sm sm:text-base ${
                    emailError 
                      ? 'border-red-500 focus:border-red-500' 
                      : 'border-gray-300 focus:border-blue-500'
                  } ${isLoading ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                  placeholder="correo@ejemplo.com"
                />
              </div>
              {emailError && (
                <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {emailError}
                </p>
              )}
            </div>
            
            <div className="mb-4 sm:mb-6">
              <label className="block text-gray-700 font-semibold mb-2 text-sm sm:text-base">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isLoading}
                  className={`w-full pl-10 pr-12 py-2 sm:pl-12 sm:pr-12 sm:py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none transition text-sm sm:text-base ${
                    isLoading ? 'bg-gray-100 cursor-not-allowed' : ''
                  }`}
                  placeholder="Ingrese su contraseña"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  className="absolute right-2 top-2 sm:right-3 sm:top-3 text-gray-500 hover:text-gray-700 disabled:opacity-50"
                >
                  {showPassword ? <EyeOff className="w-5 h-5 sm:w-6 sm:h-6" /> : <Eye className="w-5 h-5 sm:w-6 sm:h-6" />}
                </button>
              </div>
            </div>
            
            <button
              onClick={handleLogin}
              disabled={isLoading || !!emailError}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2.5 sm:py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition shadow-lg transform hover:scale-105 text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Iniciando sesión...
                </>
              ) : (
                'INICIAR SESIÓN'
              )}
            </button>
            
            <div className="mt-4 sm:mt-6 text-center text-xs sm:text-sm text-gray-600">
              <p>Barranquilla - Colombia © 2025</p>
            </div>
          </div>
        </div>
      </div>

      <ErrorModal
        isOpen={errorModal.isOpen}
        onClose={() => setErrorModal({ isOpen: false, message: '' })}
        title="Error de Autenticación"
        message={errorModal.message}
      />
    </>
  );
};

export default LoginPage;