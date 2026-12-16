"use client";

import { useState, useMemo } from "react";
import { r2, fmtBs, tasaActiva } from "@/lib/db";

export default function POS({ config, productos, onVentaExitosa }) {
  const [busqueda, setBusqueda] = useState("");
  const [carrito, setCarrito] = useState([]);
  const [tipoDocumento, setTipoDocumento] = useState("NOTA_ENTREGA");
  const [condicionVenta, setCondicionVenta] = useState("Contado");
  const [clienteRif, setClienteRif] = useState("V-00000000");
  const [clienteNombre, setClienteNombre] = useState("Cliente Contado");
  const [correoCliente, setCorreoCliente] = useState("");
  const [metodoCobro, setMetodoCobro] = useState("Punto de Venta (Débito)");
  const [procesando, setProcesando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const tasa = tasaActiva(config);

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return productos;
    return productos.filter(
      (p) =>
        (p.descripcion || "").toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q) ||
        (p.id || "").toLowerCase().includes(q)
    );
  }, [productos, busqueda]);

  const agregarAlCarrito = (producto) => {
    setMensaje(null);
    setCarrito((prev) => {
      const existe = prev.find((item) => item.id === producto.id);
      if (existe) {
        return prev.map((item) =>
          item.id === producto.id
            ? { ...item, cantidad: r2(item.cantidad + 1) }
            : item
        );
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
  };

  const cambiarCantidad = (id, delta) => {
    setCarrito((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, cantidad: r2(item.cantidad + delta) } : item
        )
        .filter((item) => item.cantidad > 0)
    );
  };

  const limpiarCarrito = () => {
    setCarrito([]);
    setMensaje(null);
  };

  const totales = useMemo(() => {
    const subtotalBs = r2(
      carrito.reduce((acc, item) => acc + r2(item.pvpBs * item.cantidad), 0)
    );
    const ivaBs = r2(subtotalBs * (parseFloat(config.ivaPct) || 0));
    const totalBs = r2(subtotalBs + ivaBs);
    const totalUSD = tasa > 0 ? r2(totalBs / tasa) : 0;
    return { subtotalBs, ivaBs, totalBs, totalUSD };
  }, [carrito, config.ivaPct, tasa]);

  const procesarVenta = async (e) => {
    e.preventDefault();
    setMensaje(null);

    if (carrito.length === 0) {
      setMensaje({ tipo: "error", texto: "Agrega productos al carrito antes de facturar." });
      return;
    }

    setProcesando(true);
    try {
      const res = await fetch("/api/ventas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: carrito.map((i) => ({ id: i.id, cantidad: i.cantidad })),
          clienteRif,
          clienteNombre,
          correoCliente,
          tipoDocumento,
          condicionVenta,
          metodoCobro,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMensaje({ tipo: "error", texto: data.error || "Error al procesar venta" });
      } else {
        setMensaje({
          tipo: "exito",
          texto: `¡Venta registrada! Comprobante generado: ${data.venta.comprobante} · Total: Bs ${fmtBs(
            data.venta.totalBs
          )} ($${data.venta.totalUSDRef})`,
        });
        setCarrito([]);
        if (onVentaExitosa) onVentaExitosa();
      }
    } catch (err) {
      setMensaje({ tipo: "error", texto: "Error de conexión con el servidor." });
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Catálogo */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <h2 className="text-lg font-bold text-slate-800">Catálogo de Productos</h2>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
              Tasa activa ({config.tasaDefecto}): Bs {fmtBs(tasa)} / USD
            </span>
          </div>
          <input
            type="text"
            placeholder="Buscar por descripción, SKU o ID..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {productosFiltrados.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500 text-sm">
            No hay productos disponibles. Agrégalos en la pestaña Inventario.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {productosFiltrados.map((prod) => (
              <button
                key={prod.id}
                type="button"
                onClick={() => agregarAlCarrito(prod)}
                className="text-left bg-white p-3.5 rounded-xl border border-slate-200 hover:border-indigo-500 hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span>{prod.sku || prod.id}</span>
                    <span
                      className={`font-semibold ${
                        prod.stock <= (prod.stockMinimo || 5)
                          ? "text-red-600"
                          : "text-emerald-600"
                      }`}
                    >
                      Stock: {prod.stock}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-800 text-sm line-clamp-2">
                    {prod.descripcion}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100">
                  <div className="text-sm font-bold text-indigo-900">
                    Bs {fmtBs(prod.pvpBs)}
                  </div>
                  <div className="text-xs text-slate-500">Ref: ${r2(prod.pvpUSD)}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Carrito y Facturación */}
      <div className="lg:col-span-5">
        <form
          onSubmit={procesarVenta}
          className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-lg font-bold text-slate-800">Carrito de Venta</h2>
            {carrito.length > 0 && (
              <button
                type="button"
                onClick={limpiarCarrito}
                className="text-xs text-red-600 hover:underline font-medium"
              >
                Limpiar carrito
              </button>
            )}
          </div>

          {mensaje && (
            <div
              className={`p-3 rounded-lg text-sm font-medium ${
                mensaje.tipo === "exito"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}
            >
              {mensaje.texto}
            </div>
          )}

          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
            {carrito.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">
                Selecciona productos del catálogo para comenzar.
              </p>
            ) : (
              carrito.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-2 text-sm"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 truncate">
                      {item.descripcion}
                    </p>
                    <p className="text-xs text-slate-500">
                      Bs {fmtBs(item.pvpBs)} c/u · Subtotal: Bs{" "}
                      {fmtBs(item.pvpBs * item.cantidad)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(item.id, -1)}
                      className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
                    >
                      -
                    </button>
                    <span className="w-7 text-center font-semibold">
                      {item.cantidad}
                    </span>
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(item.id, 1)}
                      className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tipo Documento
              </label>
              <select
                value={tipoDocumento}
                onChange={(e) => setTipoDocumento(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
              >
                <option value="NOTA_ENTREGA">NOTA_ENTREGA</option>
                <option value="FACTURA">FACTURA</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Condición Venta
              </label>
              <select
                value={condicionVenta}
                onChange={(e) => setCondicionVenta(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
              >
                <option value="Contado">Contado</option>
                <option value="Crédito">Crédito</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                RIF / Cédula Cliente
              </label>
              <input
                type="text"
                value={clienteRif}
                onChange={(e) => setClienteRif(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nombre / Razón Social
              </label>
              <input
                type="text"
                value={clienteNombre}
                onChange={(e) => setClienteNombre(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Correo Cliente
              </label>
              <input
                type="email"
                placeholder="cliente@correo.com"
                value={correoCliente}
                onChange={(e) => setCorreoCliente(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Método de Pago
              </label>
              <select
                value={metodoCobro}
                onChange={(e) => setMetodoCobro(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
              >
                <option value="Punto de Venta (Débito)">Punto de Venta (Débito)</option>
                <option value="Pago Móvil">Pago Móvil</option>
                <option value="Efectivo Bs">Efectivo Bs</option>
                <option value="Efectivo Divisas ($)">Efectivo Divisas ($)</option>
                <option value="Zelle / Binance">Zelle / Binance</option>
              </select>
            </div>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-lg space-y-1.5 text-sm border border-slate-200">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span>Bs {fmtBs(totales.subtotalBs)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>IVA ({r2((config.ivaPct || 0) * 100)}%):</span>
              <span>Bs {fmtBs(totales.ivaBs)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-200">
              <span>Total a Pagar:</span>
              <span>Bs {fmtBs(totales.totalBs)}</span>
            </div>
            <div className="flex justify-between text-xs font-semibold text-indigo-700">
              <span>Referencia Divisa:</span>
              <span>${totales.totalUSD} USD</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={procesando || carrito.length === 0}
            className="w-full py-3 rounded-lg bg-indigo-900 hover:bg-indigo-800 disabled:bg-slate-300 text-white font-bold text-sm transition"
          >
            {procesando
              ? "Procesando..."
              : tipoDocumento === "FACTURA"
              ? "Procesar Factura"
              : "Procesar Nota"}
          </button>
        </form>
      </div>
    </div>
  );
}
