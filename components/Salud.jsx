"use client";

import { useState, useEffect } from "react";
import { r2 } from "@/lib/db";

export default function Salud() {
  const [indicadores, setIndicadores] = useState({
    ingresosUSD: 0,
    egresosUSD: 0,
    gananciaNetaUSD: 0,
    margenNetaPorcentaje: 0,
  });
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const cargarSalud = async () => {
      setCargando(true);
      try {
        const res = await fetch("/api/salud");
        const data = await res.json();
        if (res.ok) setIndicadores(data);
      } finally {
        setCargando(false);
      }
    };
    cargarSalud();
  }, []);

  const cards = [
    {
      titulo: "Ingresos Totales",
      valor: `$${r2(indicadores.ingresosUSD)}`,
      emoji: "💰",
      color: "border-emerald-200 bg-emerald-50/40 text-emerald-900",
    },
    {
      titulo: "Egresos Totales",
      valor: `$${r2(indicadores.egresosUSD)}`,
      emoji: "📉",
      color: "border-red-200 bg-red-50/40 text-red-900",
    },
    {
      titulo: "Ganancia Neta",
      valor: `$${r2(indicadores.gananciaNetaUSD)}`,
      emoji: "🏦",
      color: "border-indigo-200 bg-indigo-50/40 text-indigo-900",
    },
    {
      titulo: "Margen Neto %",
      valor: `${r2(indicadores.margenNetaPorcentaje)}%`,
      emoji: "📊",
      color: "border-amber-200 bg-amber-50/40 text-amber-900",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-800">
          Salud Financiera del Comercio
        </h2>
        {cargando && <span className="text-xs text-slate-400">Calculando...</span>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <div
            key={card.titulo}
            className={`p-6 rounded-2xl border shadow-sm ${card.color}`}
          >
            <div className="text-3xl mb-3">{card.emoji}</div>
            <p className="text-xs font-semibold uppercase tracking-wide opacity-75">
              {card.titulo}
            </p>
            <p className="text-3xl font-extrabold mt-1">{card.valor}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
