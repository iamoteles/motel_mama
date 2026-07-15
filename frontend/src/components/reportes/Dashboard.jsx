import React, { useEffect, useState } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Calendar,
  DollarSign,
  Users,
  Package,
  Home,
  Clock,
  CreditCard,
  RefreshCw
} from 'lucide-react';
import VentaService from '../../services/VentaService';
import { usePermisos } from '../../hooks/usePermisos';

const Dashboard = () => {
  const permisos = usePermisos('dashboard');
  const puedeVer = permisos.includes('listar');

  const [datos, setDatos] = useState(null);
  const [diasSeleccionados, setDiasSeleccionados] = useState(30);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, [diasSeleccionados]);

  const cargarDatos = async () => {
    setCargando(true);
    const res = await VentaService.getDashboardResumen(diasSeleccionados);
    if (res.success) {
      setDatos(res.data);
    }
    setCargando(false);
  };

  // Componente de gráfico de líneas SVG
  const GraficoLineas = ({ data, height = 200 }) => {
    if (!data || data.length === 0) return <div className="text-center text-gray-400 py-8">Sin datos</div>;
    
    const maxValor = Math.max(...data.map(d => d.total));
    const minValor = Math.min(...data.map(d => d.total));
    const rango = maxValor - minValor || 1;
    
    const puntos = data.map((d, i) => {
      const x = (i / (data.length - 1)) * 100;
      const y = 100 - ((d.total - minValor) / rango) * 80 - 10; // 10% padding
      return `${x},${y}`;
    }).join(' ');
    
    return (
      <div className="relative w-full" style={{ height }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
          {/* Área bajo la curva */}
          <polygon 
            points={`0,100 ${puntos} 100,100`} 
            fill="url(#gradiente)" 
            opacity="0.3"
          />
          
          {/* Línea */}
          <polyline 
            points={puntos} 
            fill="none" 
            stroke="#3b82f6" 
            strokeWidth="0.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          
          {/* Puntos */}
          {data.map((d, i) => {
            const x = (i / (data.length - 1)) * 100;
            const y = 100 - ((d.total - minValor) / rango) * 80 - 10;
            return (
              <circle 
                key={i} 
                cx={x} 
                cy={y} 
                r="1.5" 
                fill="#3b82f6"
                className="hover:r-2 transition-all"
              >
                <title>{d.fecha}: {d.total} entradas</title>
              </circle>
            );
          })}
          
          {/* Gradiente */}
          <defs>
            <linearGradient id="gradiente" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8"/>
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0"/>
            </linearGradient>
          </defs>
        </svg>
        
        {/* Etiquetas de ejes */}
        <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-gray-400 px-2">
          <span>{data[0]?.fecha?.slice(5)}</span>
          <span>{data[Math.floor(data.length/2)]?.fecha?.slice(5)}</span>
          <span>{data[data.length-1]?.fecha?.slice(5)}</span>
        </div>
      </div>
    );
  };

  // Componente de barras horizontales
  const BarrasHorizontales = ({ data, campoValor, campoLabel, color = "blue" }) => {
    if (!data || data.length === 0) return <div className="text-center text-gray-400 py-4">Sin datos</div>;
    
    const maxValor = Math.max(...data.map(d => d[campoValor]));
    const colores = {
      blue: "bg-blue-500",
      green: "bg-green-500",
      purple: "bg-purple-500",
      orange: "bg-orange-500"
    };
    
    return (
      <div className="space-y-2">
        {data.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-24 text-xs text-gray-600 truncate" title={item[campoLabel]}>
              {item[campoLabel]}
            </div>
            <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className={`h-full ${colores[color]} rounded-full transition-all duration-500 flex items-center justify-end pr-2`}
                style={{ width: `${(item[campoValor] / maxValor) * 100}%` }}
              >
                <span className="text-xs text-white font-semibold">
                  {item[campoValor].toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Componente de barras verticales para horas
  const GraficoBarrasHoras = ({ data }) => {
    if (!data || data.length === 0) return <div className="text-center text-gray-400 py-4">Sin datos</div>;
    
    const maxValor = Math.max(...data.map(d => d.total));
    const horas = Array.from({ length: 24 }, (_, i) => {
      const horaData = data.find(d => d.hora === i);
      return { hora: i, total: horaData ? horaData.total : 0 };
    });
    
    return (
      <div className="h-32 flex items-end gap-1">
        {horas.map((h, i) => (
          <div key={i} className="flex-1 flex flex-col items-center group">
            <div 
              className="w-full bg-indigo-400 rounded-t hover:bg-indigo-600 transition-colors relative"
              style={{ height: `${(h.total / maxValor) * 100}%`, minHeight: h.total > 0 ? '4px' : '0' }}
            >
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {h.hora}:00 - {h.total}
              </div>
            </div>
            {i % 4 === 0 && (
              <span className="text-xs text-gray-400 mt-1">{h.hora}h</span>
            )}
          </div>
        ))}
      </div>
    );
  };

  // Componente de dona simple
  const GraficoDona = ({ data }) => {
    const total = Object.values(data).reduce((a, b) => a + b, 0);
    if (total === 0) return <div className="text-center text-gray-400 py-4">Sin datos</div>;
    
    const colores = { efectivo: '#10b981', nequi: '#3b82f6', datafono: '#f59e0b' };
    let acumulado = 0;
    
    return (
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 100 100" className="w-24 h-24 -rotate-90">
          {Object.entries(data).map(([tipo, valor]) => {
            const porcentaje = (valor / total) * 100;
            const dashArray = `${porcentaje} ${100 - porcentaje}`;
            const offset = 100 - acumulado;
            acumulado += porcentaje;
            
            return (
              <circle
                key={tipo}
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke={colores[tipo]}
                strokeWidth="20"
                strokeDasharray={dashArray}
                strokeDashoffset={offset}
              />
            );
          })}
          <circle cx="50" cy="50" r="25" fill="white" />
        </svg>
        <div className="space-y-1">
          {Object.entries(data).map(([tipo, valor]) => (
            <div key={tipo} className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: colores[tipo] }} />
              <span className="capitalize text-gray-600">{tipo}:</span>
              <span className="font-semibold">{valor}%</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Icono de tendencia
  const IconoTendencia = ({ tendencia, valor }) => {
    const config = {
      subio: { icono: TrendingUp, color: 'text-green-600', bg: 'bg-green-100' },
      bajo: { icono: TrendingDown, color: 'text-red-600', bg: 'bg-red-100' },
      igual: { icono: Minus, color: 'text-gray-600', bg: 'bg-gray-100' }
    };
    const { icono: Icono, color, bg } = config[tendencia];
    
    return (
      <div className={`flex items-center gap-1 ${color} ${bg} px-2 py-1 rounded-full text-sm`}>
        <Icono className="w-4 h-4" />
        <span>{Math.abs(valor)}%</span>
      </div>
    );
  };

  if (!puedeVer) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h2 className="text-xl font-semibold">Acceso restringido</h2>
          <p>No tienes permiso para ver el dashboard.</p>
        </div>
      </div>
    );
  }

  if (cargando) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white p-6 overflow-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-gray-600">Resumen de operaciones</p>
        </div>
        <div className="flex items-center gap-2">
          <select 
            value={diasSeleccionados}
            onChange={(e) => setDiasSeleccionados(parseInt(e.target.value))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          >
            <option value={7}>Últimos 7 días</option>
            <option value={15}>Últimos 15 días</option>
            <option value={30}>Últimos 30 días</option>
            <option value={60}>Últimos 60 días</option>
            <option value={90}>Últimos 90 días</option>
          </select>
          <button 
            onClick={cargarDatos}
            className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {datos && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm">Total Entradas</p>
                  <p className="text-3xl font-bold">{datos.kpis.total_entradas.toLocaleString()}</p>
                </div>
                <Users className="w-10 h-10 text-blue-200" />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <IconoTendencia tendencia={datos.kpis.tendencia} valor={datos.kpis.variacion_periodo_anterior} />
                <span className="text-blue-100 text-xs">vs período anterior</span>
              </div>
            </div>

            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-4 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm">Total Ventas</p>
                  <p className="text-3xl font-bold">${datos.kpis.total_ventas.toLocaleString()}</p>
                </div>
                <DollarSign className="w-10 h-10 text-green-200" />
              </div>
              <p className="mt-2 text-green-100 text-sm">
                Promedio: ${Math.round(datos.kpis.total_ventas / datos.kpis.total_entradas || 0).toLocaleString()}/entrada
              </p>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm">Promedio Diario</p>
                  <p className="text-3xl font-bold">{datos.kpis.promedio_diario}</p>
                </div>
                <Calendar className="w-10 h-10 text-purple-200" />
              </div>
              <p className="mt-2 text-purple-100 text-sm">
                en {datos.periodo.dias} días
              </p>
            </div>

            <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-4 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-sm">Período</p>
                  <p className="text-lg font-bold">
                    {new Date(datos.periodo.fecha_inicio).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
                    {' - '}
                    {new Date(datos.periodo.fecha_fin).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
                <Clock className="w-10 h-10 text-orange-200" />
              </div>
              <p className="mt-2 text-orange-100 text-sm">
                {datos.periodo.dias} días de análisis
              </p>
            </div>
          </div>

          {/* Gráfico principal - Curva de entradas */}
          <div className="bg-white border-2 border-gray-100 rounded-xl p-4 mb-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-500" />
              Curva de Entradas Diarias
            </h3>
            <GraficoLineas data={datos.curva_entradas} height={250} />
            <div className="mt-2 text-center text-sm text-gray-500">
              Total: {datos.curva_entradas.reduce((a, b) => a + b.total, 0)} entradas en {datos.curva_entradas.length} días con actividad
            </div>
          </div>

          {/* Grid de 2 columnas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Productos más vendidos */}
            <div className="bg-white border-2 border-gray-100 rounded-xl p-4 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Package className="w-5 h-5 text-green-500" />
                Top 10 Productos Más Vendidos
              </h3>
              <BarrasHorizontales 
                data={datos.productos_top} 
                campoValor="cantidad" 
                campoLabel="nombre"
                color="green"
              />
              <div className="mt-3 text-xs text-gray-500 flex gap-4">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Habitaciones
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-300 rounded-full"></span>
                  Patio
                </span>
              </div>
            </div>

            {/* Habitaciones más vendidas */}
            <div className="bg-white border-2 border-gray-100 rounded-xl p-4 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Home className="w-5 h-5 text-purple-500" />
                Habitaciones con Más Entradas
              </h3>
              <BarrasHorizontales 
                data={datos.habitaciones_top} 
                campoValor="entradas" 
                campoLabel="nombre"
                color="purple"
              />
              <div className="mt-3 text-xs text-gray-500">
                Total recaudado en top 10: ${datos.habitaciones_top.reduce((a, b) => a + b.ventas, 0).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Grid inferior - Horas pico y Tipos de pago */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Horas pico */}
            <div className="bg-white border-2 border-gray-100 rounded-xl p-4 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-500" />
                Distribución por Hora del Día
              </h3>
              <GraficoBarrasHoras data={datos.horas_pico} />
              <div className="mt-2 text-center text-sm text-gray-500">
                Horario de mayor actividad: {datos.horas_pico.reduce((a, b) => a.total > b.total ? a : b, datos.horas_pico[0])?.hora}:00
              </div>
            </div>

            {/* Tipos de pago */}
            <div className="bg-white border-2 border-gray-100 rounded-xl p-4 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-orange-500" />
                Métodos de Pago
              </h3>
              <GraficoDona data={datos.tipos_pago} />
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="bg-green-50 p-2 rounded">
                  <p className="text-xs text-gray-600">Efectivo</p>
                  <p className="font-bold text-green-600">{datos.tipos_pago.efectivo}%</p>
                </div>
                <div className="bg-blue-50 p-2 rounded">
                  <p className="text-xs text-gray-600">Nequi</p>
                  <p className="font-bold text-blue-600">{datos.tipos_pago.nequi}%</p>
                </div>
                <div className="bg-orange-50 p-2 rounded">
                  <p className="text-xs text-gray-600">Datáfono</p>
                  <p className="font-bold text-orange-600">{datos.tipos_pago.datafono}%</p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;