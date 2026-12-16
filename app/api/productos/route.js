import { NextResponse } from "next/server";
import {
  readDb,
  writeDb,
  r2,
  nuevaId,
  calcularPreciosProducto,
  calcularEstadoStock,
} from "@/lib/db";

export async function GET() {
  try {
    const db = readDb();
    const productosEnriquecidos = db.productos.map((p) => {
      const precios = calcularPreciosProducto(p, db.config);
      const alerta = calcularEstadoStock(p);
      return {
        ...p,
        ...precios,
        alerta,
      };
    });
    return NextResponse.json(productosEnriquecidos);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al obtener productos" },
      { status: 400 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    if (!body.descripcion || !body.descripcion.trim()) {
      return NextResponse.json(
        { error: "La descripción del producto es obligatoria" },
        { status: 400 }
      );
    }

    const db = readDb();
    const precios = calcularPreciosProducto(body, db.config);

    const nuevoProducto = {
      id: nuevaId("P"),
      sku: (body.sku || "").trim(),
      descripcion: body.descripcion.trim(),
      categoria: (body.categoria || "General").trim(),
      costoBultoUSD: r2(body.costoBultoUSD),
      unidadesBulto: Math.max(1, parseInt(body.unidadesBulto, 10) || 1),
      costoUSD: r2(body.costoUSD),
      costoBaseUSD: precios.costoBaseUSD,
      cpp: precios.costoBaseUSD,
      margen: r2(body.margen),
      modoPrecio: (body.modoPrecio || "AUTO").toUpperCase(),
      pvpUSDManual: r2(body.pvpUSDManual),
      pvpBsManual: r2(body.pvpBsManual),
      pvpUSD: precios.pvpUSD,
      pvpBs: precios.pvpBs,
      pvpBlindadoUSD: precios.pvpBlindadoUSD,
      pvpBlindadoBs: precios.pvpBlindadoBs,
      stock: r2(body.stock),
      stockMinimo: r2(body.stockMinimo || 5),
      fechaCreacion: new Date().toISOString(),
      fechaUltimaVenta: null,
    };

    nuevoProducto.alerta = calcularEstadoStock(nuevoProducto);

    db.productos.push(nuevoProducto);
    writeDb(db);

    return NextResponse.json(nuevoProducto, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al crear producto" },
      { status: 400 }
    );
  }
}
