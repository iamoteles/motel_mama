import React, { useEffect, useState } from 'react';
import { X, Save, Key } from 'lucide-react';
import PerfilService from '../../services/PerfilService';
import ConfirmDialog from '../common/ConfirmDialog';

const PermisosModal = ({ isOpen, onClose, perfil }) => {
  const [permisos, setPermisos] = useState([]);

  const [exitConfirm, setExitConfirm] = useState({
      isOpen: false
    });

  useEffect(() => {
    if (perfil) {
      PerfilService.getPermisos(perfil.id)
        .then(res => {
          if (res.success) {
            // Limpia: solo modulo y acciones, sin null/undefined
            const cleaned = res.data.map(p => ({
              modulo: p.modulo,
              acciones: (p.acciones || []).filter(a => a)
            }));
            setPermisos(cleaned);
          } else {
            setPermisos([]);
          }
        })
        .catch(() => setPermisos([]));
    }
  }, [perfil]);

  if (!isOpen || !perfil) return null;

  const tieneAccion = (modulo, accion) => {
    return permisos.find(p => p.modulo === modulo)?.acciones?.includes(accion) || false;
  };

  const toggleAccion = (modulo, accion) => {
    const idx = permisos.findIndex(p => p.modulo === modulo);
    let nuevos = [...permisos];
    if (idx === -1) {
      nuevos.push({ modulo, acciones: [accion] });
    } else {
      const acciones = nuevos[idx].acciones.includes(accion)
        ? nuevos[idx].acciones.filter(a => a !== accion)
        : [...nuevos[idx].acciones, accion];
      if (acciones.length) nuevos[idx].acciones = acciones;
      else nuevos.splice(idx, 1);
    }
    setPermisos(nuevos);
  };

  const accionesPara = (m) => {
    const esCrud = ['empleados','usuarios','perfiles','productos','proveedores','tipo-habitacion','habitacion','tipo-gasto','regimen','gastos','caja_menor','tipo_reserva','reservar'].includes(m);
    return esCrud ? ['listar','adicionar','editar','borrar'] : ['listar','editar'];
  };

  // Agrupa módulos por sección (menú)
  const secciones = {
  'Dashboard': ['dashboard'],
  'Habitaciones': ['habitaciones'],
  'Movimiento': ['patio', 'sacar_stock'],
  'Reservas': ['tipo_reserva', 'reservar'],
  'Caja': ['caja_menor', 'cerrar_arqueo', 'gastos'],
  'Informacion Gnral': ['empleados', 'productos', 'proveedores', 'tipo-habitacion', 'habitacion', 'tipo-gasto', 'regimen'],
  'Reportes': ['reporte_gastos', 'reporte_arqueo', 'reporte_historialh', 'reporte_vproductos', 'reporte_entradas_habitaciones', 'reporte_entradas_mensual'],
  'Administracion': ['usuarios', 'perfiles', 'reportes_programado'],
  'Configuracion': ['limpiar-hab', 'empresa']
};

  // Seleccionar / deseleccionar toda una sección
  const estaTodaSeleccionada = (seccion) => {
    const modulos = secciones[seccion];
    return modulos.every(m => accionesPara(m).every(a => tieneAccion(m, a)));
  };

  const toggleSeccion = (seccion) => {
    const modulos = secciones[seccion];
    const todosMarcados = estaTodaSeleccionada(seccion);
    const nuevos = [...permisos];
    for (const m of modulos) {
      const idx = nuevos.findIndex(p => p.modulo === m);
      if (todosMarcados) {
        // Deselecciona todo
        if (idx !== -1) nuevos.splice(idx, 1);
      } else {
        // Selecciona todo
        if (idx === -1) nuevos.push({ modulo: m, acciones: accionesPara(m) });
        else nuevos[idx].acciones = accionesPara(m);
      }
    }
    setPermisos(nuevos);
  };

  const handleSave = () => {
    setExitConfirm({
      isOpen: true,
    });
  };

  const exitDesact = async () => {
    setExitConfirm({ isOpen: false });

    // Limpia el array (sin comentarios, sin undefined, sin null)
    const cleanPermisos = permisos.map(p => ({
      modulo: p.modulo,
      acciones: p.acciones.filter(a => a), // ← elimina null/undefined
      perfil_id: perfil.id
    }));

    const result = await PerfilService.updatePermisos(perfil.id, cleanPermisos);
    if (result.success) {
      onClose();
    } else {
      setErrorModal({
        isOpen: true,
        message: result.error
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2"><Key className="w-6 h-6" /> Permisos - {perfil.nombre}</h2>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition"><X className="w-6 h-6" /></button>
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-6 max-h-[70vh] overflow-y-auto">
            {Object.entries(secciones).map(([seccion, modulos]) => (
              <div key={seccion} className="border rounded-lg p-4 bg-gray-50">
                {/* Título + Seleccionar todo / ninguno */}
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-700">{seccion}</h3>
                  <button
                    type="button"
                    onClick={() => toggleSeccion(seccion)}
                    className="text-sm text-blue-600 hover:underline"
                  >
                    {estaTodaSeleccionada(seccion) ? 'Deseleccionar todo' : 'Seleccionar todo'}
                  </button>
                </div>

                {/* Submenús con check-box */}
                <div className="space-y-3">
                  {modulos.map(m => (
                    <div key={m} className="flex items-center justify-between">
                      <span className="capitalize text-sm">{m.replace('-', ' ')}</span>
                      <div className="flex gap-2">
                        {accionesPara(m).map(a => (
                          <label key={a} className="flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={tieneAccion(m, a)}
                              onChange={() => toggleAccion(m, a)}
                            />
                            <span className="capitalize text-xs">{a}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gray-100 p-4 flex gap-4 justify-end">
          <button onClick={onClose} className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-semibold">Cancelar</button>
          <button onClick={handleSave} className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold">
            <Save className="w-5 h-5" /> Guardar
          </button>
        </div>
        <ConfirmDialog
          isOpen={exitConfirm.isOpen}
          type="success"
          message={`Permisos guardados correctamente!`}          
          confirmText="Aceptar"
          onConfirm={exitDesact}
          showCancel={false}
        />
      </div>
    </div>
  );
};

export default PermisosModal;