/**
 * Obtiene la información del usuario actual desde localStorage
 * @returns {Object|null} Objeto con {id, email, nombre} o null si no existe
 */
export const getUserData = () => {
  try {
    const userDataStr = localStorage.getItem('user_data');
    
    if (!userDataStr) {
      console.warn('⚠️ No hay user_data en localStorage');
      return null;
    }
    
    const userData = JSON.parse(userDataStr);
    
    if (!userData.email) {
      console.warn('⚠️ user_data no tiene email');
      return null;
    }
    
    // ✅ RETORNAR EXACTAMENTE LO QUE HAY
    return {
      id: userData.id,           // 🆕 IMPORTANTE: Incluir el ID
      email: userData.email,
      nombre: userData.nombre || userData.email.split('@')[0]
    };
    
  } catch (error) {
    console.error('❌ Error parseando user_data:', error);
    return null;
  }
};

/**
 * Verifica si hay un usuario logueado
 */
export const isUserLoggedIn = () => {
  return !!localStorage.getItem('token') && !!getUserData();
};

/**
 * Obtiene solo el email del usuario
 */
export const getUserEmail = () => {
  const userData = getUserData();
  return userData ? userData.email : null;
};

/**
 * Obtiene solo el nombre del usuario
 */
export const getUserName = () => {
  const userData = getUserData();
  return userData ? userData.nombre : null;
};

export default getUserData;