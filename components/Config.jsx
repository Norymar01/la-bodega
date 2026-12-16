"use client";

import { useState, useEffect } from "react";

export default function Config({ config, onGuardarConfig }) {
  const [form, setForm] = useState(config);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    setForm(config);
  }, [config]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setMensaje("");
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setMensaje(data.error || "Error al guardar configuración");
      } else {
        setMensaje("Configuración guardada correctamente.");
        if (onGuardarConfig) onGuardarConfig(data);
      }
    } catch (err) {
      setMensaje("Error de conexión al guardar");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-6"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-lg font-bold text-slate-800">
          Configuración General y Fiscal (SENIAT)
        </h2>
        <button
          type="submit"
          disabled={guardando}
          className="px-5 py-2 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold"
        >
          {guardando ? "Guardando..." : "Guardar Cambios"}
        </button>
      </div>

      {mensaje && (
        <div className="p-3 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-sm font-medium">
          {mensaje}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Nombre Empresa
          </label>
          <input
            type="text"
            value={form.nombreEmpresa || ""}
            onChange={(e) => handleChange("nombreEmpresa", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            RIF
          </label>
          <input
            type="text"
            value={form.rif || ""}
            onChange={(e) => handleChange("rif", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Dirección Fiscal
          </label>
          <input
            type="text"
            value={form.direccion || ""}
            onChange={(e) => handleChange("direccion", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Tasa BCV (Bs)
          </label>
          <input
            type="number"
            step="0.01"
            value={form.tasaBCV ?? 0}
            onChange={(e) => handleChange("tasaBCV", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Tasa Binance (Bs)
          </label>
          <input
            type="number"
            step="0.01"
            value={form.tasaBinance ?? 0}
            onChange={(e) => handleChange("tasaBinance", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Tasa Euro (Bs)
          </label>
          <input
            type="number"
            step="0.01"
            value={form.tasaEuro ?? 0}
            onChange={(e) => handleChange("tasaEuro", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Tasa por Defecto
          </label>
          <select
            value={form.tasaDefecto || "BINANCE"}
            onChange={(e) => handleChange("tasaDefecto", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          >
            <option value="BCV">BCV</option>
            <option value="BINANCE">BINANCE</option>
            <option value="EURO">EURO</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            IVA (decimal, ej. 0.16)
          </label>
          <input
            type="number"
            step="0.01"
            value={form.ivaPct ?? 0.16}
            onChange={(e) => handleChange("ivaPct", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Porcentaje Diezmo (decimal)
          </label>
          <input
            type="number"
            step="0.01"
            value={form.porcentajeDiezmo ?? 0.1}
            onChange={(e) => handleChange("porcentajeDiezmo", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            PIN Administrador
          </label>
          <input
            type="text"
            value={form.pinAdmin || ""}
            onChange={(e) => handleChange("pinAdmin", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Próxima Factura (Correlativo)
          </label>
          <input
            type="number"
            value={form.proximaFactura ?? 1}
            onChange={(e) => handleChange("proximaFactura", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Correo Contador
          </label>
          <input
            type="email"
            value={form.correoContador || ""}
            onChange={(e) => handleChange("correoContador", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Comisión Débito (%)
          </label>
          <input
            type="number"
            step="0.01"
            value={form.comisionDebito ?? 2.5}
            onChange={(e) => handleChange("comisionDebito", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Comisión Pago Móvil (%)
          </label>
          <input
            type="number"
            step="0.01"
            value={form.comisionPagoMovil ?? 0.3}
            onChange={(e) => handleChange("comisionPagoMovil", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Comisión Fija (Bs)
          </label>
          <input
            type="number"
            step="0.01"
            value={form.comisionFijaBs ?? 15}
            onChange={(e) => handleChange("comisionFijaBs", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Límite Global Fiado (USD)
          </label>
          <input
            type="number"
            step="0.01"
            value={form.limiteGlobalFiado ?? 0}
            onChange={(e) => handleChange("limiteGlobalFiado", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Modo Blindaje
          </label>
          <select
            value={form.modoBlindaje || "RANGO"}
            onChange={(e) => handleChange("modoBlindaje", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          >
            <option value="RANGO">RANGO</option>
            <option value="EDITABLE">EDITABLE</option>
            <option value="AUTOMATICO">AUTOMATICO</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Blindaje Rango (%)
          </label>
          <input
            type="number"
            step="0.1"
            value={form.blindajeRango ?? 5}
            onChange={(e) => handleChange("blindajeRango", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Blindaje Editable (%)
          </label>
          <input
            type="number"
            step="0.1"
            value={form.blindajeEditable ?? 5}
            onChange={(e) => handleChange("blindajeEditable", e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-6 pt-3 border-t border-slate-100 text-sm">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(form.fiadoActivo)}
            onChange={(e) => handleChange("fiadoActivo", e.target.checked)}
            className="w-4 h-4 text-indigo-600 rounded"
          />
          <span className="font-medium text-slate-700">Fiado Activo</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(form.diezmoActivo)}
            onChange={(e) => handleChange("diezmoActivo", e.target.checked)}
            className="w-4 h-4 text-indigo-600 rounded"
          />
          <span className="font-medium text-slate-700">Diezmo Activo</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(form.correoAutoActivo)}
            onChange={(e) => handleChange("correoAutoActivo", e.target.checked)}
            className="w-4 h-4 text-indigo-600 rounded"
          />
          <span className="font-medium text-slate-700">Correo Automático Activo</span>
        </label>
      </div>
    </form>
  );
}
