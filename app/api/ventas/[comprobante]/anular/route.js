import { NextResponse } from "next/server";
import { readDb, writeDb, r2 } from "@/lib/db";

export async function POST(request, { params }) {
  try {
    const body = await request.json();
    const { pin } = body || {};
    const db = readDb();

    if (String(pin || "") !== String(db.config.pinAdmin)) {
      return NextResponse.json(
        { error: "PIN de administrador incorrecto" },
        { status: 403 }
      );
    }

    const comprobante = decodeURIComponent(params.comprobante || "");
    const venta = db.ventas.find((v) => v.comprobante === comprobante);

    if (!venta) {
      return NextResponse.json(
        { error: `Comprobante ${comprobante} no encontrado` },
        { status: 404 }
      );
    }

    if (venta.estadoVenta === "ANULADA") {
      return NextResponse.json(
        { error: "Esta venta ya se encuentra anulada" },
        { status: 400 }
      );
    }

    const partes = String(venta.detalleProductos || "").split("|");
    let devueltos = 0;

    for (const parte of partes) {
      const antesDeSigno = parte.split("¬")[0].trim();
      const match = antesDeSigno.match(/^([\d.,]+)x\s(.+)$/);
      if (match) {
        const cantStr = match[1].replace(",", ".");
        const cantidad = r2(parseFloat(cantStr));
        const descripcion = match[2].trim();

        const producto = db.productos.find(
          (p) => p.descripcion.trim().toLowerCase() === descripcion.toLowerCase()
        );
        if (producto && cantidad > 0) {
          producto.stock = r2(producto.stock + cantidad);
          devueltos += 1;
        }
      }
    }

    venta.estadoVenta = "ANULADA";
    venta.estadoCobro = "ANULADO";
    venta.fechaAnulacion = new Date().toISOString();

    writeDb(db);

    return NextResponse.json({
      exito: true,
      devueltos,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al anular venta" },
      { status: 400 }
    );
  }
}
