"use client";

import { useState } from "react";
import { r2, fmtBs } from "@/lib/db";

export default function Inventario({ productos, onActualizar }) {
  const [form, setForm] = useState({
    sku: "",
    descripcion: "",
    categoria: "Víveres",
    costoUSD: "",
    margen: "30",
    stock: "",
    modoPrecio: "AUTO",
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setGuardando(true);
    try {
      const res = await fetch("/api/productos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          costoUSD: parseFloat(form.costoUSD) || 0,
          margen: parseFloat(form.margen) || 0,
          stock: parseFloat(form.stock) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Error al guardar producto");
      } else {
        setForm({
          sku: "",
          descripcion: "",
          categoria: "Víveres",
          costoUSD: "",
          margen: "30",
          stock: "",
          modoPrecio: "AUTO",
        });
        if (onActualizar) onActualizar();
      }
    } catch (err) {
      setError("Error de conexión al guardar producto");
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (id, descripcion) => {
    const pin = window.prompt(
      `Ingresa el PIN de administrador para eliminar "${descripcion}":`
    );
    if (!pin) return;

    try {
      const res = await fetch(
        `/api/productos/${encodeURIComponent(id)}?pin=${encodeURIComponent(pin)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "No se pudo eliminar el producto");
      } else if (onActualizar) {
        onActualizar();
      }
    } catch (err) {
      alert("Error de conexión al eliminar");
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-bold text-slate-800 mb-4">
          Nuevo Producto en Inventario
        </h2>
        {error && (
          <div className="mb-3 p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">
            {error}
          </div>
        )}
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              SKU
            </label>
            <input
              type="text"
              placeholder="Ej: HAR-01"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Descripción *
            </label>
            <input
              type="text"
              placeholder="Harina de Maíz 1Kg"
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Categoría
            </label>
            <input
              type="text"
              value={form.categoria}
              onChange={(e) => setForm({ ...form, categoria: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Costo USD
            </label>
            <input
              type="number"
              step="0.01"
              placeholder="1.00"
              value={form.costoUSD}
              onChange={(e) => setForm({ ...form, costoUSD: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Margen %
            </label>
            <input
              type="number"
              step="0.1"
              value={form.margen}
              onChange={(e) => setForm({ ...form, margen: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Stock
            </label>
            <input
              type="number"
              step="0.01"
              placeholder="20"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Modo Precio
            </label>
            <select
              value={form.modoPrecio}
              onChange={(e) => setForm({ ...form, modoPrecio: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="AUTO">AUTO</option>
              <option value="MANUAL_USD">MANUAL_USD</option>
              <option value="MANUAL_BS">MANUAL_BS</option>
            </select>
          </div>
          <div className="lg:col-span-8 flex justify-end pt-2">
            <button
              type="submit"
              disabled={guardando}
              className="px-5 py-2.5 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold transition"
            >
              {guardando ? "Guardando..." : "Guardar Producto"}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Descripción</th>
              <th className="px-4 py-3 text-right">Costo USD</th>
              <th className="px-4 py-3 text-right">Margen %</th>
              <th className="px-4 py-3 text-right">PVP Bs</th>
              <th className="px-4 py-3 text-right text-indigo-800">
                PVP Blindado Bs
              </th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {productos.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                  No hay productos registrados en el inventario.
                </td>
              </tr>
            ) : (
              productos.map((p) => {
                const bajoStock = p.stock <= (p.stockMinimo || 5);
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {p.sku || p.id}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {p.descripcion}
                      <span className="block text-xs text-slate-400">
                        {p.categoria} · {p.alerta}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">${r2(p.costoBaseUSD)}</td>
                    <td className="px-4 py-3 text-right">{r2(p.margen)}%</td>
                    <td className="px-4 py-3 text-right font-semibold">
                      Bs {fmtBs(p.pvpBs)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-indigo-700 bg-indigo-50/50">
                      Bs {fmtBs(p.pvpBlindadoBs)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold ${
                        bajoStock ? "text-red-600" : "text-slate-800"
                      }`}
                    >
                      {p.stock}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleEliminar(p.id, p.descripcion)}
                        className="px-3 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
