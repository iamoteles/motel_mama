from repositories.base import BaseRepository
from models.configuracion import ConfiguracionDB

class ConfiguracionRepository(BaseRepository[ConfiguracionDB]):
    def get_by_clave(self, clave: str):
        """Obtener configuración por clave"""
        return self.db.query(ConfiguracionDB).filter(ConfiguracionDB.clave == clave).first()
    
    def search_by_clave(self, clave: str):
        """Buscar configuraciones que contengan la clave"""
        return self.db.query(ConfiguracionDB).filter(
            ConfiguracionDB.clave.like(f"%{clave}%")
        ).all()
    
    def update_valor_by_clave(self, clave: str, nuevo_valor: str):
        """Actualizar solo el valor de una configuración por clave"""
        config = self.get_by_clave(clave)
        if config:
            config.valor = nuevo_valor
            self.db.commit()
            self.db.refresh(config)
            return config
        return None