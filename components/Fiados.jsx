"use client";

import { useState, useEffect } from "react";
import { r2, fmtBs } from "@/lib/db";

export default function Fiados({ config }) {
  const [dataFiado, setDataFiado] = useState(null);
  const [form, setForm] = useState({
    rif: "",
    montoUSD: "",
    metodoPago: "Efectivo Divisas ($)",
    notas: "",
  });
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState(null);

  const cargarFiados = async () => {
    setCargando(true);
    try {
      const res = await fetch("/api/fiado");
      const json = await res.json();
      setDataFiado(json);
    } catch (err) {
      setDataFiado([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarFiados();
  }, [config.fiadoActivo]);

  const registrarAbono = async (e) => {
    e.preventDefault();
    setMensaje(null);
    try {
      const res = await fetch("/api/fiado", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          montoUSD: parseFloat(form.montoUSD) || 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMensaje({ tipo: "error", texto: json.error || "Error al registrar abono" });
      } else {
        setMensaje({
          tipo: "exito",
          texto: `Abono de $${r2(form.montoUSD)} registrado correctamente.`,
        });
        setForm({
          rif: "",
          montoUSD: "",
          metodoPago: "Efectivo Divisas ($)",
          notas: "",
        });
        cargarFiados();
      }
    } catch (err) {
      setMensaje({ tipo: "error", texto: "Error de conexión" });
    }
  };

  if (cargando) {
    return <div className="text-sm text-slate-500">Cargando cuentas por cobrar...</div>;
  }

  if (Array.isArray(dataFiado)) {
    return (
      <div className="bg-amber-50 border border-amber-200 p-5 rounded-xl text-amber-900 text-sm">
        El módulo de fiado / crédito se encuentra desactivado. Actívalo en{" "}
        <strong>Configuración → Fiado Activo</strong>.
      </div>
    );
  }

  const { cuentas = [], dineroEnLaCalle = { totalUSD: 0, totalBs: 0, cantClientes: 0 } } =
    dataFiado || {};

  return (
    <div className="space-y-6">
      {/* Card roja superior */}
      <div className="bg-red-600 text-white p-5 rounded-xl shadow-sm">
        <p className="text-xs uppercase tracking-wider opacity-85 font-semibold">
          Cartera Pendiente
        </p>
        <p className="text-2xl font-bold mt-1">
          Dinero en la calle: ${r2(dineroEnLaCalle.totalUSD)} · Bs{" "}
          {fmtBs(dineroEnLaCalle.totalBs)} ({dineroEnLaCalle.cantClientes} clientes)
        </p>
      </div>

      {/* Formulario inline de abono */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-base font-bold text-slate-800 mb-3">
          Registrar Abono a Cuenta
        </h3>
        {mensaje && (
          <div
            className={`mb-3 p-3 rounded-lg text-sm ${
              mensaje.tipo === "exito"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            {mensaje.texto}
          </div>
        )}
        <form
          onSubmit={registrarAbono}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              RIF Cliente
            </label>
            <input
              type="text"
              placeholder="V-12345678"
              value={form.rif}
              onChange={(e) => setForm({ ...form, rif: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Monto USD
            </label>
            <input
              type="number"
              step="0.01"
              placeholder="10.00"
              value={form.montoUSD}
              onChange={(e) => setForm({ ...form, montoUSD: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Método de Pago
            </label>
            <select
              value={form.metodoPago}
              onChange={(e) => setForm({ ...form, metodoPago: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="Efectivo Divisas ($)">Efectivo Divisas ($)</option>
              <option value="Pago Móvil">Pago Móvil</option>
              <option value="Punto de Venta">Punto de Venta</option>
              <option value="Zelle / Binance">Zelle / Binance</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Notas
            </label>
            <input
              type="text"
              placeholder="Referencia / comentario"
              value={form.notas}
              onChange={(e) => setForm({ ...form, notas: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold"
          >
            Registrar Abono
          </button>
        </form>
      </div>

      {/* Tabla de clientes */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">RIF</th>
              <th className="px-4 py-3">Nombre</th>
              <th className="px-4 py-3 text-right">Límite USD</th>
              <th className="px-4 py-3 text-right">Deuda USD</th>
              <th className="px-4 py-3 text-right">Disponible USD</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cuentas.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                  No hay cuentas por cobrar registradas.
                </td>
              </tr>
            ) : (
              cuentas.map((c) => (
                <tr key={c.rif} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">{c.rif}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{c.nombre}</td>
                  <td className="px-4 py-3 text-right">${r2(c.limiteUSD)}</td>
                  <td className="px-4 py-3 text-right font-bold text-red-600">
                    ${r2(c.saldoUSD)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-600">
                    ${r2(c.disponibleUSD)}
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
