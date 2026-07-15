import os

import pymysql


def main():
    connection = pymysql.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "3307")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", "Motel2025"),
        database=os.getenv("DB_NAME", "mmama"),
    )

    try:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT COUNT(*)
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                  AND TABLE_NAME = 'reservas'
                  AND COLUMN_NAME = 'metodo_pago'
                """
            )
            exists = cursor.fetchone()[0] > 0

            if not exists:
                cursor.execute(
                    """
                    ALTER TABLE reservas
                        ADD COLUMN metodo_pago VARCHAR(30) NOT NULL DEFAULT 'sin_pago' AFTER estado,
                        ADD COLUMN referencia_pago VARCHAR(100) NULL AFTER metodo_pago,
                        ADD COLUMN valor_pagado VARCHAR(12) NOT NULL DEFAULT '0' AFTER referencia_pago
                    """
                )
                print("OK: columnas metodo_pago, referencia_pago y valor_pagado agregadas.")
            else:
                print("OK: las columnas de pago ya existen.")

        connection.commit()
    finally:
        connection.close()


if __name__ == "__main__":
    main()
