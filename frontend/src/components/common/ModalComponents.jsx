// src/components/common/ModalComponents.jsx
import React, { useState, useCallback } from 'react';
import { X, AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';

// Modal de Confirmación
const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, type = 'warning' }) => {
  if (!isOpen) return null;

  const icons = {
    warning: <AlertTriangle className="w-12 h-12 text-yellow-500" />,
    error: <AlertCircle className="w-12 h-12 text-red-500" />,
    success: <CheckCircle className="w-12 h-12 text-green-500" />,
    info: <Info className="w-12 h-12 text-blue-500" />
  };

  const colors = {
    warning: 'from-yellow-600 to-orange-600',
    error: 'from-red-600 to-pink-600',
    success: 'from-green-600 to-emerald-600',
    info: 'from-blue-600 to-indigo-600'
  };

  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className={`bg-gradient-to-r ${colors[type]} text-white p-4 rounded-t-xl`}>
          <h3 className="text-xl font-bold">{title}</h3>
        </div>

        <div className="p-6">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="mb-4">
              {icons[type]}
            </div>
            <p className="text-gray-700 text-base">{message}</p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-semibold transition active:scale-95"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirm}
              className={`flex-1 px-4 py-2.5 ${
                type === 'error' || type === 'warning' 
                  ? 'bg-red-600 hover:bg-red-700' 
                  : 'bg-green-600 hover:bg-green-700'
              } text-white rounded-lg font-semibold transition active:scale-95`}
            >
              Confirmar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Modal de Alerta (solo informativo)
const AlertModal = ({ isOpen, onClose, title, message, type = 'info' }) => {
  if (!isOpen) return null;

  const icons = {
    warning: <AlertTriangle className="w-12 h-12 text-yellow-500" />,
    error: <AlertCircle className="w-12 h-12 text-red-500" />,
    success: <CheckCircle className="w-12 h-12 text-green-500" />,
    info: <Info className="w-12 h-12 text-blue-500" />
  };

  const colors = {
    warning: 'from-yellow-600 to-orange-600',
    error: 'from-red-600 to-pink-600',
    success: 'from-green-600 to-emerald-600',
    info: 'from-blue-600 to-indigo-600'
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className={`bg-gradient-to-r ${colors[type]} text-white p-4 rounded-t-xl flex items-center justify-between`}>
          <h3 className="text-xl font-bold">{title}</h3>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded-lg transition active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="mb-4">
              {icons[type]}
            </div>
            <p className="text-gray-700 text-base whitespace-pre-line">{message}</p>
          </div>

          <button
            onClick={onClose}
            className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition active:scale-95"
          >
            Aceptar
          </button>
        </div>
      </div>
    </div>
  );
};

// Hook personalizado para usar los modales (OPTIMIZADO)
export const useModal = () => {
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'warning',
    onConfirm: () => {}
  });

  const [alertModal, setAlertModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info'
  });

  // useCallback para evitar re-renders innecesarios
  const showConfirm = useCallback((title, message, onConfirm, type = 'warning') => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      type,
      onConfirm
    });
  }, []);

  const showAlert = useCallback((title, message, type = 'info') => {
    setAlertModal({
      isOpen: true,
      title,
      message,
      type
    });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmModal(prev => ({ ...prev, isOpen: false }));
  }, []);

  const closeAlert = useCallback(() => {
    setAlertModal(prev => ({ ...prev, isOpen: false }));
  }, []);

  const ModalComponents = useCallback(() => (
    <>
      {confirmModal.isOpen && (
        <ConfirmModal
          isOpen={confirmModal.isOpen}
          onClose={closeConfirm}
          onConfirm={confirmModal.onConfirm}
          title={confirmModal.title}
          message={confirmModal.message}
          type={confirmModal.type}
        />
      )}
      {alertModal.isOpen && (
        <AlertModal
          isOpen={alertModal.isOpen}
          onClose={closeAlert}
          title={alertModal.title}
          message={alertModal.message}
          type={alertModal.type}
        />
      )}
    </>
  ), [confirmModal, alertModal, closeConfirm, closeAlert]);

  return {
    showConfirm,
    showAlert,
    ModalComponents
  };
};