"use client";

import { useState, useEffect } from "react";
import { fmtBs } from "@/lib/db";

export default function Historial({ onAnulacion }) {
  const [ventas, setVentas] = useState([]);
  const [cargando, setCargando] = useState(true);

  const cargarVentas = async () => {
    setCargando(true);
    try {
      const res = await fetch("/api/ventas");
      const data = await res.json();
      setVentas(Array.isArray(data) ? data : []);
    } catch (err) {
      setVentas([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarVentas();
  }, []);

  const anularVenta = async (comprobante) => {
    const pin = window.prompt(
      `Ingresa el PIN de administrador para anular el comprobante ${comprobante}:`
    );
    if (!pin) return;

    try {
      const res = await fetch(
        `/api/ventas/${encodeURIComponent(comprobante)}/anular`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Error al anular venta");
      } else {
        alert(`Venta anulada. Productos restaurados al stock: ${data.devueltos}`);
        cargarVentas();
        if (onAnulacion) onAnulacion();
      }
    } catch (err) {
      alert("Error de conexión al anular");
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-800">
          Historial de Ventas y Facturación
        </h2>
        <button
          type="button"
          onClick={cargarVentas}
          className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 font-medium text-slate-700"
        >
          Actualizar
        </button>
      </div>

      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
          <tr>
            <th className="px-4 py-3">Comprobante</th>
            <th className="px-4 py-3">Tipo Doc</th>
            <th className="px-4 py-3">Fecha</th>
            <th className="px-4 py-3">Cliente</th>
            <th className="px-4 py-3 text-right">Total Bs</th>
            <th className="px-4 py-3 text-center">Estado</th>
            <th className="px-4 py-3 text-center">Acción</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {cargando ? (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                Cargando historial...
              </td>
            </tr>
          ) : ventas.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                Aún no se han registrado ventas.
              </td>
            </tr>
          ) : (
            ventas.map((v) => {
              const anulada = v.estadoVenta === "ANULADA";
              return (
                <tr key={v.comprobante} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                    {v.comprobante}
                  </td>
                  <td className="px-4 py-3 text-xs">{v.tipoDoc}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {new Date(v.fecha).toLocaleString("es-VE")}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-slate-800">
                      {v.clienteNombre}
                    </span>
                    <span className="block text-xs text-slate-400">
                      {v.clienteRif}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold">
                    Bs {fmtBs(v.totalBs)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        anulada
                          ? "bg-red-100 text-red-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {v.estadoVenta}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {!anulada && (
                      <button
                        type="button"
                        onClick={() => anularVenta(v.comprobante)}
                        className="px-3 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold"
                      >
                        Anular
                      </button>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
