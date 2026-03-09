import React, { useEffect, useState } from 'react';
import { Save, X, Building2, FileText } from 'lucide-react';
import EmpresaService from '../../services/EmpresaService';
import RegimenService from '../../services/RegimenService';
import ErrorModal from '../common/ErrorModal';
import ConfirmDialog from '../common/ConfirmDialog';
import jsPDF from 'jspdf';
import { usePermisos } from '../../hooks/usePermisos';

const EmpresaConfig = () => {
  const permisos = usePermisos('empresa');
  const puedeListar = permisos.includes('listar');
  const puedeEditar = permisos.includes('editar');

  const [original, setOriginal] = useState(null);
  const [formData, setFormData] = useState({
    nombre: '',
    nit: '',
    direccion: '',
    telefono: '',
    id_regimen: 1
  });
  const [regimenes, setRegimenes] = useState([]);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' });
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, action: '' });

  useEffect(() => {
    loadEmpresa();
    loadRegimenes();
  }, []);

  const loadEmpresa = async () => {
    const res = await EmpresaService.getEmpresa();
    if (res.success) {
      setOriginal(res.data);
      setFormData({
        nombre: res.data.nombre,
        nit: res.data.nit,
        direccion: res.data.direccion || '',
        telefono: res.data.telefono || '',
        id_regimen: res.data.id_regimen
      });
    } else {
      setErrorModal({ isOpen: true, message: res.error });
    }
    setIsLoading(false);
  };

  const loadRegimenes = async () => {
    const res = await RegimenService.getAll();
    if (res.success) setRegimenes(res.data);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: name === 'id_regimen' ? parseInt(value) : value });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es requerido';
    if (!formData.nit.trim()) newErrors.nit = 'El NIT es requerido';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setConfirmModal({ isOpen: true, action: 'save' });
  };

  const confirmSave = async () => {
    const res = await EmpresaService.updateEmpresa(formData);
    if (res.success) {
      setOriginal(res.data);
      alert('Empresa actualizada con éxito');
    } else {
      setErrorModal({ isOpen: true, message: res.error });
    }
    setConfirmModal({ isOpen: false, action: '' });
  };

  const handleCancel = () => {
    if (JSON.stringify(formData) !== JSON.stringify(original)) {
      setConfirmModal({ isOpen: true, action: 'cancel' });
    } else {
      resetForm();
    }
  };

  const confirmCancel = () => {
    resetForm();
    setConfirmModal({ isOpen: false, action: '' });
  };

  const resetForm = () => {
    setFormData({
      nombre: original?.nombre || '',
      nit: original?.nit || '',
      direccion: original?.direccion || '',
      telefono: original?.telefono || '',
      id_regimen: original?.id_regimen || 1
    });
    setErrors({});
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Ficha de Empresa', 14, 20);
    doc.setFontSize(12);
    doc.text(`Nombre: ${formData.nombre}`, 14, 35);
    doc.text(`NIT: ${formData.nit}`, 14, 45);
    doc.text(`Dirección: ${formData.direccion || 'No definida'}`, 14, 55);
    doc.text(`Teléfono: ${formData.telefono || 'No definido'}`, 14, 65);
    const regimen = regimenes.find(r => r.id === formData.id_regimen);
    doc.text(`Régimen: ${regimen?.nombre || 'No definido'}`, 14, 75);
    doc.save('ficha-empresa.pdf');
  };

  if (isLoading) return <div className="p-6 text-gray-500">Cargando...</div>;

  if (!puedeListar) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver las configuraciones de la empresa.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-lg overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
            <Building2 className="w-6 h-6 text-blue-600" />
            Configuración
          </h1>
          <p className="text-gray-600 mt-2">Ajuste los parámetros del sistema</p>
        </div>

        {/* Formulario */}
        <div className="p-6 space-y-8">
          <div>
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Datos de la Empresa</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Nombre de la Empresa <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="nombre"
                  value={formData.nombre}
                  onChange={handleChange}
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.nombre ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Ej: Mi Empresa S.A.S."
                />
                {errors.nombre && (
                  <p className="mt-1 text-sm text-red-500">{errors.nombre}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  NIT <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="nit"
                  value={formData.nit}
                  onChange={handleChange}
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.nit ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Ej: 900123456-7"
                />
                {errors.nit && (
                  <p className="mt-1 text-sm text-red-500">{errors.nit}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Dirección
                </label>
                <input
                  type="text"
                  name="direccion"
                  value={formData.direccion}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Calle, número, ciudad"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Teléfono
                </label>
                <input
                  type="text"
                  name="telefono"
                  value={formData.telefono}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ej: 3001234567"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Régimen
                </label>
                <select
                  name="id_regimen"
                  value={formData.id_regimen}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {regimenes.map(r => (
                    <option key={r.id} value={r.id}>{r.nombre}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Sección: Guardar */}
          <div className="border-t border-gray-200 pt-6">
            <p className="text-sm text-gray-600 mb-4">Valor actual: {formData.nombre || 'Sin nombre'}</p>
            <div className="flex justify-between items-center">
              <div className="flex gap-3">
                {puedeEditar && (
                  <button
                    onClick={handleSave}
                    className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
                  >
                    <Save className="w-5 h-5" />
                    Guardar Cambios
                  </button>
                )}
                <button
                  onClick={handleCancel}
                  className="flex items-center gap-2 px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-semibold"
                >
                  <X className="w-5 h-5" />
                  Cancelar
                </button>
              </div>
              {puedeEditar && (
                <button
                  onClick={exportToPDF}
                  className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold"
                >
                  <FileText className="w-5 h-5" />
                  Exportar PDF
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modales */}
      <ErrorModal
        isOpen={errorModal.isOpen}
        onClose={() => setErrorModal({ isOpen: false, message: '' })}
        title="Error"
        message={errorModal.message}
      />
      <ConfirmDialog
        isOpen={confirmModal.isOpen}
        type="warning"
        message={
          confirmModal.action === 'save'
            ? '¿Confirma que desea guardar los cambios?'
            : '¿Descartar los cambios realizados?'
        }
        confirmText={confirmModal.action === 'save' ? 'Guardar' : 'Descartar'}
        cancelText="Cancelar"
        onConfirm={confirmModal.action === 'save' ? confirmSave : confirmCancel}
        onCancel={() => setConfirmModal({ isOpen: false, action: '' })}
      />
    </div>
  );
};

export default EmpresaConfig;