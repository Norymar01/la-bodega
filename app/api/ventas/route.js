import { NextResponse } from "next/server";
import {
  readDb,
  writeDb,
  r2,
  tasaActiva,
  calcularPreciosProducto,
  nuevaId,
} from "@/lib/db";

export async function GET() {
  try {
    const db = readDb();
    return NextResponse.json([...db.ventas].reverse());
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al obtener historial de ventas" },
      { status: 400 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      items = [],
      clienteRif = "V-00000000",
      clienteNombre = "Cliente Contado",
      clienteDireccion = "",
      correoCliente = "",
      cajero = "Caja Principal",
      tipoDocumento = "NOTA_ENTREGA",
      condicionVenta = "Contado",
      plazoCredito = 0,
      metodoCobro = "Efectivo",
    } = body;

    const db = readDb();
    const tasa = tasaActiva(db.config);

    if (tasa <= 0) {
      return NextResponse.json(
        { error: "La tasa de cambio activa debe ser mayor a 0. Configúrala primero." },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "El carrito está vacío. Agrega al menos un producto." },
        { status: 400 }
      );
    }

    // Validar todos los items antes de mutar (transacción atómica)
    let subtotalBs = 0;
    let costoTotal = 0;
    const lineasProcesadas = [];

    for (const item of items) {
      const cantidad = r2(item.cantidad);
      if (cantidad <= 0) {
        return NextResponse.json(
          { error: "La cantidad de cada producto debe ser mayor a 0." },
          { status: 400 }
        );
      }

      const prod = db.productos.find((p) => p.id === item.id);
      if (!prod) {
        return NextResponse.json(
          { error: `Producto no encontrado (${item.id})` },
          { status: 404 }
        );
      }

      if (r2(prod.stock) < cantidad) {
        return NextResponse.json(
          { error: `Stock insuficiente para ${prod.descripcion}. Disponible: ${prod.stock}` },
          { status: 400 }
        );
      }

      const precios = calcularPreciosProducto(prod, db.config);
      const precioUnitBs = precios.pvpBs;
      const subtotalLinea = r2(precioUnitBs * cantidad);
      const cppUnit = r2(prod.cpp || prod.costoBaseUSD || 0);

      subtotalBs = r2(subtotalBs + subtotalLinea);
      costoTotal = r2(costoTotal + cppUnit * cantidad);

      lineasProcesadas.push({
        prod,
        cantidad,
        precioUnitBs,
        subtotalLinea,
      });
    }

    const ivaPct = parseFloat(db.config.ivaPct) || 0;
    const ivaBs = r2(subtotalBs * ivaPct);
    const totalBs = r2(subtotalBs + ivaBs);
    const totalUSDRef = r2(totalBs / tasa);
    const gananciaRealUSD = r2(totalUSDRef - costoTotal);

    const condUpper = String(condicionVenta || "").toUpperCase();
    const esCredito = condUpper.includes("CRÉD") || condUpper.includes("CRED");
    const estadoCobro = esCredito ? "PENDIENTE" : "PAGADO";

    let tipoDoc = String(tipoDocumento || "NOTA_ENTREGA").toUpperCase();
    if (estadoCobro === "PENDIENTE" && db.config.fiadoActivo) {
      tipoDoc = "FACTURA";
    }

    let comprobante = "";
    if (tipoDoc === "FACTURA") {
      const numFact = parseInt(db.config.proximaFactura, 10) || 1;
      comprobante = `FACT-000${numFact}`;
      db.config.proximaFactura = numFact + 1;
    } else {
      comprobante = `V-000${db.ventas.length + 1}`;
    }

    // Aplicar descuento de inventario
    const ahora = new Date().toISOString();
    for (const linea of lineasProcesadas) {
      linea.prod.stock = r2(linea.prod.stock - linea.cantidad);
      linea.prod.fechaUltimaVenta = ahora;
    }

    const detalleProductos = lineasProcesadas
      .map(
        (l) =>
          `${l.cantidad}x ${l.prod.descripcion} ¬ ${r2(l.precioUnitBs)} ¬ ${r2(l.subtotalLinea)}`
      )
      .join(" | ");

    const venta = {
      comprobante,
      fecha: ahora,
      clienteRif: (clienteRif || "V-00000000").trim(),
      clienteNombre: (clienteNombre || "Cliente Contado").trim(),
      clienteDireccion: (clienteDireccion || "").trim(),
      correoCliente: (correoCliente || "").trim(),
      detalleProductos,
      condicionVenta,
      plazoCredito: esCredito ? parseInt(plazoCredito, 10) || 15 : 0,
      metodoCobro,
      totalUSDRef,
      totalUSD: totalUSDRef,
      totalBs,
      subtotalBs,
      ivaBs,
      estadoVenta: "PROCESADA",
      estadoCobro,
      cajero,
      tipoDoc,
      numeroControl: "PENDIENTE",
      costoTotalVentaCPP: costoTotal,
      gananciaRealUSD,
    };

    db.ventas.push(venta);

    // Registrar cuenta por cobrar si es crédito / fiado
    if (esCredito) {
      const rifClean = venta.clienteRif.toUpperCase();
      let cuenta = db.cuentasPorCobrar.find(
        (c) => String(c.rif).toUpperCase() === rifClean
      );

      if (!cuenta) {
        const limite =
          r2(db.config.limiteGlobalFiado) > 0
            ? r2(db.config.limiteGlobalFiado)
            : totalUSDRef;
        cuenta = {
          rif: rifClean,
          nombre: venta.clienteNombre,
          limiteUSD: limite,
          saldoUSD: 0,
          disponibleUSD: limite,
          ultimaActualizacion: ahora,
        };
        db.cuentasPorCobrar.push(cuenta);
      }

      cuenta.saldoUSD = r2(cuenta.saldoUSD + totalUSDRef);
      cuenta.disponibleUSD = r2(cuenta.limiteUSD - cuenta.saldoUSD);
      cuenta.ultimaActualizacion = ahora;

      db.movimientosFiado.push({
        id: nuevaId("MF"),
        fecha: ahora,
        rif: rifClean,
        nombre: cuenta.nombre,
        tipo: "CARGO",
        montoUSD: totalUSDRef,
        comprobante,
        metodoPago: condicionVenta,
        notas: `Venta a crédito ${comprobante}`,
      });
    }

    writeDb(db);

    return NextResponse.json({
      exito: true,
      venta,
      tasaUsada: tasa,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al procesar la venta" },
      { status: 400 }
    );
  }
}
