"use client";

import { useState, useEffect, useCallback } from "react";
import POS from "@/components/POS";
import Inventario from "@/components/Inventario";
import Fiados from "@/components/Fiados";
import Historial from "@/components/Historial";
import Gastos from "@/components/Gastos";
import Salud from "@/components/Salud";
import Config from "@/components/Config";
import { fmtBs, tasaActiva } from "@/lib/db";

const TABS = [
  { id: "POS", label: "POS (Punto de Venta)" },
  { id: "INVENTARIO", label: "Inventario" },
  { id: "FIADOS", label: "Cuentas por Cobrar" },
  { id: "HISTORIAL", label: "Historial Ventas" },
  { id: "GASTOS", label: "Gastos / Compras" },
  { id: "SALUD", label: "Salud Financiera" },
  { id: "CONFIG", label: "Configuración" },
];

export default function HomePage() {
  const [tabActiva, setTabActiva] = useState("POS");
  const [config, setConfig] = useState({
    nombreEmpresa: "LA BODEGA",
    rif: "J-00000000",
    direccion: "Barinas, Venezuela",
    tasaBCV: 0,
    tasaBinance: 0,
    tasaEuro: 0,
    tasaDefecto: "BINANCE",
    ivaPct: 0.16,
  });
  const [productos, setProductos] = useState([]);

  const cargarTodo = useCallback(async () => {
    try {
      const [resCfg, resProd] = await Promise.all([
        fetch("/api/config"),
        fetch("/api/productos"),
      ]);
      if (resCfg.ok) {
        const cfgData = await resCfg.json();
        setConfig(cfgData);
      }
      if (resProd.ok) {
        const prodData = await resProd.json();
        setProductos(Array.isArray(prodData) ? prodData : []);
      }
    } catch (err) {
      // Silencioso en carga inicial
    }
  }, []);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  const tasa = tasaActiva(config);

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Sidebar izquierdo indigo-950 */}
      <aside className="w-full md:w-64 bg-indigo-950 text-white flex flex-col justify-between shrink-0">
        <div>
          <div className="p-6 flex items-center gap-3 border-b border-indigo-900">
            <div className="w-10 h-10 rounded-full bg-amber-400 text-indigo-950 flex items-center justify-center font-extrabold text-xl shadow">
              א
            </div>
            <div>
              <h1 className="font-extrabold tracking-wide text-base leading-tight">
                {config.nombreEmpresa || "LA BODEGA"}
              </h1>
              <p className="text-xs text-indigo-300">{config.rif}</p>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {TABS.map((tab) => {
              const activa = tabActiva === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTabActiva(tab.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                    activa
                      ? "bg-amber-400 text-indigo-950 font-bold shadow-sm"
                      : "text-indigo-100 hover:bg-indigo-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 m-3 rounded-xl bg-indigo-900/70 text-xs space-y-1">
          <div className="text-indigo-300">Tasa Activa ({config.tasaDefecto})</div>
          <div className="text-base font-bold text-amber-300">
            Bs {fmtBs(tasa)}
          </div>
          <div className="text-[11px] text-indigo-300 truncate">
            {config.direccion}
          </div>
        </div>
      </aside>

      {/* Contenido principal */}
      <main className="flex-1 p-4 sm:p-8 overflow-y-auto">
        <header className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              {TABS.find((t) => t.id === tabActiva)?.label}
            </h2>
            <p className="text-xs text-slate-500">
              Gestión Comercial y Facturación · Venezuela
            </p>
          </div>
        </header>

        {tabActiva === "POS" && (
          <POS
            config={config}
            productos={productos}
            onVentaExitosa={cargarTodo}
          />
        )}
        {tabActiva === "INVENTARIO" && (
          <Inventario productos={productos} onActualizar={cargarTodo} />
        )}
        {tabActiva === "FIADOS" && <Fiados config={config} />}
        {tabActiva === "HISTORIAL" && <Historial onAnulacion={cargarTodo} />}
        {tabActiva === "GASTOS" && <Gastos />}
        {tabActiva === "SALUD" && <Salud />}
        {tabActiva === "CONFIG" && (
          <Config
            config={config}
            onGuardarConfig={(nuevaCfg) => {
              setConfig(nuevaCfg);
              cargarTodo();
            }}
          />
        )}
      </main>
    </div>
  );
}
