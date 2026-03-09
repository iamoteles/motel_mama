# utils/configuracion_helper.py
# Versión ultra-simple que usa directamente tu ConfiguracionService

from sqlalchemy.orm import Session

def get_tiempo_limpieza(db: Session) -> int:
    """
    Obtener tiempo de limpieza desde tu servicio existente
    """
    try:
        from services.configuracion import ConfiguracionService
        
        service = ConfiguracionService(db)
        config = service.get_by_id(1)  # ID 1 = cleanupTimeMinutes
        
        if config:
            # Intentar obtener el valor (puede ser cleanupTimeMinutes o cleanup_time_minutes)
            tiempo = getattr(config, 'cleanupTimeMinutes', None) or \
                     getattr(config, 'cleanup_time_minutes', None) or \
                     getattr(config, 'valor', 5)
            
            tiempo = int(tiempo)
            print(f"⏰ Tiempo limpieza: {tiempo} min")
            return tiempo
        
        return 5
            
    except Exception as e:
        print(f"⚠️ Error config: {e}")
        return 5