import { apiRequest } from './api';

const ConfigurationService = {
    getConfigurationValue: async (clave) => {
        try {
            const response = await apiRequest(`/configuracion/clave/${clave}`, {
            method: 'GET'
            });

            return {
            success: true,
            data: response // ✅ debe devolver { valor: "..." }
            };
        } catch (error) {
            console.error(`Error al obtener configuración para clave ${clave}:`, error);
            return {
            success: false,
            error: error.message || `Error al obtener configuración para clave ${clave}`,
            status: error.status
            };
        }
    },

    updateConfigurationValue: async (clave, valor) => {
        try {
            const response = await apiRequest(`/configuracion/clave/${clave}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ valor: String(valor) }) // ✅ backend espera string
            });

            return {
            success: true,
            data: response
            };
        } catch (error) {
            console.error(`Error al actualizar configuración para clave ${clave}:`, error);
            return {
            success: false,
            error: error.message || `Error al actualizar configuración para clave ${clave}`,
            status: error.status
            };
        }
    }
};

export default ConfigurationService;