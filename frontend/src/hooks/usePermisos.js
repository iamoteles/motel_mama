import { useAppContext } from '../context/AppContext';

export const usePermisos = (modulo) => {
  const { userPermisos } = useAppContext();
  if (!userPermisos || !userPermisos[modulo]) return [];
  return userPermisos[modulo];
};