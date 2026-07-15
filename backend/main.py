from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config.database import Base, engine
from routes import (
    usuario,
    perfil,
    permiso,
    auth,
    proveedor,
    empleado,
    tipo_habitacion,
    tipo_habitacion_reserva,
    producto,
    habitacion,
    empresa,
    regimen,
    reportes_programados,
    configuracion,
    patio,
    arqueo,
    tipo_gasto,
    alimentar_producto,
    gastos_otros,
    gastos_empleados,
    gastos_proveedores,
    habitaciones,
    venta,
    reserva,
    caja_menor,
    venta_productos,
    reporte_entradas_habitaciones,
    reporte_entradas_mensual,
    dashboard,
    resumen_arqueo,
    arqueo_cierre
)
from routes.arqueo import router as arqueo_router
from routes.reportes_programados import inicializar_scheduler_desde_bd
from config.database import SessionLocal
from routes import habitacion_historial

# Limpieza habitaciones
from utils.limpieza_scheduler import limpieza_scheduler
from contextlib import asynccontextmanager

# 🆕 Importar router SSE
from routes import sse

# Crear tablas
Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("🚀 Iniciando aplicación...")
    print("✅ Scheduler de limpieza iniciado")
    yield
    # Shutdown
    limpieza_scheduler.shutdown()
    print("🛑 Aplicación detenida")

app = FastAPI(
    title="API CRUD Multi-Entidad con JWT y SSE",
    description="API con arquitectura por capas, autenticación JWT y Server-Sent Events - Python 3.14",
    version="2.1.0",  # 🆕 Versión actualizada
    lifespan=lifespan  # 🆕 AGREGAR ESTO
)

# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción, especifica tu dominio exacto
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrar routers
# *****************************************************
# 🆕 Server-Sent Events (SSE) - DEBE IR PRIMERO
app.include_router(sse.router)
# *****************************************************
# Autenticación
app.include_router(auth.router)
app.include_router(usuario.router)
app.include_router(perfil.router)
app.include_router(permiso.router)
# *****************************************************
# CRUDs
app.include_router(proveedor.router)
app.include_router(empleado.router)
app.include_router(tipo_habitacion.router)
app.include_router(producto.router)
app.include_router(habitacion.router)
app.include_router(empresa.router)
app.include_router(regimen.router)
app.include_router(tipo_gasto.router)
app.include_router(alimentar_producto.router)
app.include_router(reportes_programados.router)
# ******************************************************
# Gastos
app.include_router(gastos_otros.router)
app.include_router(gastos_empleados.router)
app.include_router(gastos_proveedores.router)
# ******************************************************
# Configuración de tiempo de limpieza y precio amanecida
app.include_router(configuracion.router)
# ******************************************************
# Ventas por patio
app.include_router(patio.router)
# ******************************************************
# Caja menor
app.include_router(caja_menor.router)
# ******************************************************
# Ventas por habitaciones con productos
app.include_router(venta.router_venta)
app.include_router(habitaciones.router)
app.include_router(habitacion_historial.router)
app.include_router(dashboard.router)
# ******************************************************
# Reserva
app.include_router(tipo_habitacion_reserva.router)
app.include_router(reserva.router)
# ******************************************************
# Arqueo
app.include_router(arqueo.router)
app.include_router(arqueo_router)
app.include_router(resumen_arqueo.router)
app.include_router(arqueo_cierre.router)
# ******************************************************
# Reportes
app.include_router(venta_productos.router)
app.include_router(reporte_entradas_habitaciones.router)
app.include_router(reporte_entradas_mensual.router)
# ******************************************************

@app.get("/")
def root():
    return {
        "mensaje": "API CRUD con arquitectura por capas, JWT y SSE",
        "version": "2.1.0",
        "python": "3.14",
        "arquitectura": "Clean Architecture (Capas)",
        "seguridad": "JWT Bearer Token",
        "tiempo_real": "Server-Sent Events (SSE)",  # 🆕
        "entidades": ["Productos", "Usuarios", "Habitaciones"],
        "autenticacion": {
            "registro": "POST /usuarios",
            "login": "POST /auth/login",
            "perfil": "GET /usuarios/me"
        },
        "sse": {  # 🆕
            "eventos": "GET /sse/events",
            "health": "GET /sse/health"
        },
        "endpoints_principales": {
            "articulos": "/articulos",
            "habitaciones": "/habitaciones/estado",
            "sse_events": "/sse/events"  # 🆕
        },
        "docs": "/docs"
    }

# Iniciar servidor
if __name__ == "__main__":
    import uvicorn
    print("🚀 Iniciando API Motel Mama con SSE")
    print("📡 Endpoint SSE: http://0.0.0.0:8000/sse/events")
    print("🏥 SSE Health: http://0.0.0.0:8000/sse/health")
    print("📚 Documentación: http://0.0.0.0:8000/docs")
    
    uvicorn.run(
        app, 
        host="0.0.0.0", 
        port=8000
    )