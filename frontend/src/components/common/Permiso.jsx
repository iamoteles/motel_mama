import React from 'react';
import { useAppContext } from '../../context/AppContext';

const Permiso = ({ modulo, accion, children, fallback = null }) => {
  const { userPermisos } = useAppContext();
  const acciones = userPermisos[modulo] || [];
  const tieneAcceso = acciones.includes(accion);

  return tieneAcceso ? <>{children}</> : <>{fallback}</>;
};

export default Permiso;