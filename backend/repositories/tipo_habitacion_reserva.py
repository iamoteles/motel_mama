from repositories.base import BaseRepository
from models.tipo_habitacion_reserva import TipoHabitacionReservaDB


class TipoHabitacionReservaRepository(BaseRepository[TipoHabitacionReservaDB]):

    def get_activos(self):
        return (
            self.db.query(TipoHabitacionReservaDB)
            .filter(TipoHabitacionReservaDB.activo == 1)
            .all()
        )

    def get_by_tipo_habitacion_id(self, tipo_habitacion_id: int):
        return (
            self.db.query(TipoHabitacionReservaDB)
            .filter(TipoHabitacionReservaDB.tipo_habitacion_id == tipo_habitacion_id)
            .all()
        )