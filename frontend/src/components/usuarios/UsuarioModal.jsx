import React, { useEffect, useState } from 'react';
import { X, Save, Key, Mail, User } from 'lucide-react';
import PerfilService from '../../services/PerfilService';
import UsuarioService from '../../services/UsuarioService';

const UsuarioModal = ({ isOpen, onClose, onSaveSuccess, usuario }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    password: '',
    activo: 1,
    perfil_id: null
  });
  const [errors, setErrors] = useState({});
  const [perfiles, setPerfiles] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Cargar perfiles con el service
    PerfilService.getAll()
        .then(res => {
        if (res.success) {
            setPerfiles(res.data);
        } else {
            console.error('Error al cargar perfiles:', res.error);
            setPerfiles([]);
        }
        })
        .catch(err => {
        console.error('Excepción al cargar perfiles:', err);
        setPerfiles([]);
        });

    // Resto del formulario
    if (usuario) {
        setFormData({
        nombre: usuario.nombre,
        email: usuario.email,
        password: '',
        activo: usuario.activo,
        perfil_id: usuario.perfil.id ? parseInt(usuario.perfil.id) : ''
        });
    } else {
        setFormData({
        nombre: '',
        email: '',
        password: '',
        activo: 1,
        perfil_id: ''
        });
    }
  }, [usuario]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors = {};
    if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es requerido';
    if (!formData.email.trim()) newErrors.email = 'El email es requerido';
    
    // Validación de contraseña: requerida al crear, opcional al editar
    // Si se escribe algo, debe tener mínimo 6 caracteres (tanto en crear como editar)
    if (!usuario && !formData.password.trim()) {
      newErrors.password = 'La contraseña es requerida';
    } else if (formData.password.trim() && formData.password.length < 6) {
      newErrors.password = 'Mínimo 6 caracteres';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setIsLoading(true);

    // Limpia y convierte antes de enviar
    const dataToSend = {
      nombre: formData.nombre.trim(),
      email: formData.email.trim(),
      activo: Number(formData.activo),
      perfil_id: formData.perfil_id ? Number(formData.perfil_id) : null
    };

    try {
      let result;

      if (usuario) {
        // Modo edición
        // 1. Actualizar datos del usuario (PUT)
        result = await UsuarioService.update(usuario.id, dataToSend);
        
        // 2. Si hay contraseña válida, actualizarla con PATCH
        if (result.success && formData.password.trim()) {
          const passwordResult = await UsuarioService.updatePassword(usuario.id, formData.password.trim());
          if (!passwordResult.success) {
            // Si falla el PATCH de contraseña, mostrar error
            setErrors({ password: 'Error al actualizar contraseña: ' + passwordResult.error });
            setIsLoading(false);
            return;
          }
        }
      } else {
        // Modo creación
        dataToSend.password = formData.password.trim();
        result = await UsuarioService.create(dataToSend);
      }

      if (result.success) {
        onSaveSuccess(); // Solo notifica éxito, el padre recarga la lista
        onClose();
      } else {
        setErrors({ submit: result.error });
      }
    } catch (error) {
      console.error('Error en handleSubmit:', error);
      setErrors({ submit: 'Error inesperado al guardar' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: name === 'activo' ? parseInt(value) : value });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{usuario ? 'Editar Usuario' : 'Nuevo Usuario'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition"><X className="w-6 h-6" /></button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Nombre <span className="text-red-500">*</span></label>
            <input type="text" name="nombre" value={formData.nombre} onChange={handleChange} className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none ${errors.nombre ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'}`} placeholder="Ej: Juan Pérez" />
            {errors.nombre && <p className="mt-1 text-sm text-red-500">{errors.nombre}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Email <span className="text-red-500">*</span></label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input type="email" name="email" value={formData.email} onChange={handleChange} className={`w-full pl-10 pr-4 py-2 border-2 rounded-lg focus:outline-none ${errors.email ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'}`} placeholder="correo@ejemplo.com" />
            </div>
            {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Contraseña {usuario ? <span className="text-gray-500 font-normal">(opcional)</span> : <span className="text-red-500">*</span>}
            </label>
            <div className="relative">
              <Key className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input 
                type="password" 
                name="password" 
                value={formData.password} 
                onChange={handleChange} 
                className={`w-full pl-10 pr-4 py-2 border-2 rounded-lg focus:outline-none ${errors.password ? 'border-red-500' : 'border-gray-300 focus:border-blue-500'}`} 
                placeholder={usuario ? 'Dejar vacío para mantener' : 'Mínimo 6 caracteres'} 
              />
            </div>
            {errors.password && <p className="mt-1 text-sm text-red-500">{errors.password}</p>}
            {usuario && formData.password && !errors.password && (
              <p className="mt-1 text-sm text-blue-600">
                Se actualizará la contraseña al guardar
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Perfil</label>
            <select name="perfil_id" value={String(formData.perfil_id || '')} onChange={handleChange} className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none">
              <option value="">-- Sin perfil --</option>
              {perfiles.map(p => (
                <option key={p.id} value={String(p.id)}>{p.nombre}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Estado</label>
            <select name="activo" value={formData.activo} onChange={handleChange} className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none">
              <option value={1}>Activo</option>
              <option value={0}>Inactivo</option>
            </select>
          </div>
          
          {errors.submit && (
            <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
              {errors.submit}
            </div>
          )}
        </div>

        <div className="bg-gray-100 p-4 flex gap-4 justify-end">
          <button onClick={onClose} disabled={isLoading} className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-semibold disabled:opacity-50">Cancelar</button>
          <button onClick={handleSubmit} disabled={isLoading} className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold disabled:opacity-50">
            <Save className="w-5 h-5" /> {isLoading ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UsuarioModal;