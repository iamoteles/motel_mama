import React from 'react';
import { AlertCircle } from 'lucide-react';

const ConfirmDialog = ({ 
  isOpen, 
  message, 
  onConfirm, 
  onCancel,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  confirmButtonClass,
  cancelButtonClass,
  type = 'warning',
  showCancel = true
}) => {
  if (!isOpen) return null;

  const iconColors = {
    warning: 'text-yellow-500',
    danger: 'text-red-500',
    info: 'text-blue-500',
    success: 'text-green-500'
  };

  const defaultButtonColors = {
    warning: 'bg-blue-600 hover:bg-blue-700',
    danger: 'bg-red-600 hover:bg-red-700',
    info: 'bg-blue-600 hover:bg-blue-700',
    success: 'bg-green-600 hover:bg-green-700'
  };

  const iconColor = iconColors[type] || iconColors.warning;
  const buttonColor = confirmButtonClass || defaultButtonColors[type];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4 animate-scale-in">
        <div className="flex items-start gap-3 mb-4">
          <AlertCircle className={`w-6 h-6 ${iconColor} flex-shrink-0 mt-1`} />
          <p className="text-gray-800 text-lg">{message}</p>
        </div>
        <div className="flex gap-3 justify-end">
          {showCancel && (
            <button
              onClick={onCancel}
              className={`px-6 py-2 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-semibold transition-colors ${cancelButtonClass || ''}`}
            >
              {cancelText}
            </button>
          )}
          <button
            onClick={onConfirm}
            className={`px-6 py-2 text-white rounded-lg font-semibold transition-colors ${buttonColor}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
      <style jsx>{`
        @keyframes scale-in {
          from { transform: scale(0.9); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .animate-scale-in {
          animation: scale-in 0.2s ease-out;
        }
      `}</style>
    </div>
  );
};

export default ConfirmDialog;