"use client";

import { useState, useEffect } from "react";
import { r2, fmtBs } from "@/lib/db";

export default function Gastos() {
  const [gastos, setGastos] = useState([]);
  const [form, setForm] = useState({
    tipoEgreso: "Compra Mercancía",
    descripcionProv: "",
    montoUSD: "",
  });
  const [guardando, setGuardando] = useState(false);

  const cargarGastos = async () => {
    try {
      const res = await fetch("/api/gastos");
      const data = await res.json();
      setGastos(Array.isArray(data) ? data : []);
    } catch (err) {
      setGastos([]);
    }
  };

  useEffect(() => {
    cargarGastos();
  }, []);

  const registrarGasto = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const res = await fetch("/api/gastos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          montoUSD: parseFloat(form.montoUSD) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Error al registrar gasto");
      } else {
        setForm({
          tipoEgreso: "Compra Mercancía",
          descripcionProv: "",
          montoUSD: "",
        });
        cargarGastos();
      }
    } catch (err) {
      alert("Error de conexión");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-bold text-slate-800 mb-4">
          Registrar Gasto o Compra
        </h2>
        <form
          onSubmit={registrarGasto}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Tipo de Egreso
            </label>
            <select
              value={form.tipoEgreso}
              onChange={(e) => setForm({ ...form, tipoEgreso: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="Compra Mercancía">Compra Mercancía</option>
              <option value="Servicios Públicos">Servicios Públicos</option>
              <option value="Alquiler">Alquiler</option>
              <option value="Nómina">Nómina</option>
              <option value="Impuestos SENIAT">Impuestos SENIAT</option>
              <option value="Otros Operativos">Otros Operativos</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Descripción / Proveedor
            </label>
            <input
              type="text"
              placeholder="Distribuidora Los Andes C.A."
              value={form.descripcionProv}
              onChange={(e) =>
                setForm({ ...form, descripcionProv: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              required
            />
          </div>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Monto USD
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="50.00"
                value={form.montoUSD}
                onChange={(e) => setForm({ ...form, montoUSD: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                required
              />
            </div>
            <button
              type="submit"
              disabled={guardando}
              className="px-4 py-2 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold"
            >
              Registrar
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Descripción</th>
              <th className="px-4 py-3 text-right">Monto USD</th>
              <th className="px-4 py-3 text-right">Monto Bs</th>
              <th className="px-4 py-3 text-right">IVA Bs</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {gastos.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  No hay gastos registrados.
                </td>
              </tr>
            ) : (
              gastos.map((g) => (
                <tr key={g.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">{g.id}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {new Date(g.fecha).toLocaleString("es-VE")}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium">{g.tipoEgreso}</td>
                  <td className="px-4 py-3">{g.descripcionProv}</td>
                  <td className="px-4 py-3 text-right font-semibold">
                    ${r2(g.montoUSD)}
                  </td>
                  <td className="px-4 py-3 text-right">Bs {fmtBs(g.montoBs)}</td>
                  <td className="px-4 py-3 text-right text-slate-500">
                    Bs {fmtBs(g.ivaBs)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
