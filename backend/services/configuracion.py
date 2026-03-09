from fastapi import HTTPException
from sqlalchemy.orm import Session
from repositories.configuracion import ConfiguracionRepository
from schemas.configuracion import ConfiguracionUpdate
from models.configuracion import ConfiguracionDB

class ConfiguracionService:
    def __init__(self, db: Session):
        self.repository = ConfiguracionRepository(ConfiguracionDB, db)
    
    def get_all(self, skip: int = 0, limit: int = 100):
        """Obtener todas las configuraciones"""
        return self.repository.get_all(skip, limit)
    
    def get_by_id(self, config_id: int):
        """Obtener configuración por ID"""
        config = self.repository.get_by_id(config_id)
        if not config:
            raise HTTPException(status_code=404, detail="Configuración no encontrada")
        return config
    
    def get_by_clave(self, clave: str):
        """Obtener configuración por clave"""
        config = self.repository.get_by_clave(clave)
        if not config:
            raise HTTPException(status_code=404, detail=f"Configuración con clave '{clave}' no encontrada")
        return config
    
    def search_by_clave(self, clave: str):
        """Buscar configuraciones por clave (búsqueda parcial)"""
        return self.repository.search_by_clave(clave)
    
    def update(self, config_id: int, configuracion: ConfiguracionUpdate):
        """Actualizar configuración existente"""
        # Si se actualiza la clave, verificar que no exista otra con esa clave
        if configuracion.clave:
            existing = self.repository.get_by_clave(configuracion.clave)
            if existing and existing.id != config_id:
                raise HTTPException(
                    status_code=400,
                    detail=f"Ya existe otra configuración con la clave '{configuracion.clave}'"
                )
        
        update_data = configuracion.model_dump(exclude_unset=True)
        updated = self.repository.update(config_id, update_data)
        if not updated:
            raise HTTPException(status_code=404, detail="Configuración no encontrada")
        return updated
    
    def update_by_clave(self, clave: str, valor: str):
        """Actualizar valor de configuración por clave"""
        config = self.repository.update_valor_by_clave(clave, valor)
        if not config:
            raise HTTPException(
                status_code=404,
                detail=f"Configuración con clave '{clave}' no encontrada"
            )
        return config