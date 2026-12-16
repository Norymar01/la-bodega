import { NextResponse } from "next/server";
import { readDb, writeDb, r2, tasaActiva } from "@/lib/db";

export async function GET() {
  try {
    const db = readDb();
    return NextResponse.json([...db.gastos].reverse());
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al obtener gastos" },
      { status: 400 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      tipoEgreso = "Operativo",
      descripcionProv = "",
      montoUSD = 0,
      metodoPago = "Efectivo",
    } = body;

    if (!descripcionProv.trim()) {
      return NextResponse.json(
        { error: "La descripción o proveedor es obligatoria" },
        { status: 400 }
      );
    }

    const monto = r2(montoUSD);
    if (monto <= 0) {
      return NextResponse.json(
        { error: "El monto en USD debe ser mayor a 0" },
        { status: 400 }
      );
    }

    const db = readDb();
    const tasa = tasaActiva(db.config);
    const ivaPct = parseFloat(db.config.ivaPct) || 0;

    const montoBs = r2(monto * tasa);
    const baseBs = r2(montoBs / (1 + ivaPct));
    const ivaBs = r2(montoBs - baseBs);

    const gasto = {
      id: `E-000${db.gastos.length + 1}`,
      fecha: new Date().toISOString(),
      tipoEgreso,
      descripcionProv: descripcionProv.trim(),
      montoUSD: monto,
      montoBs,
      baseBs,
      ivaBs,
      metodoPago,
      tasaUsada: tasa,
    };

    db.gastos.push(gasto);
    writeDb(db);

    return NextResponse.json(gasto, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al registrar gasto" },
      { status: 400 }
    );
  }
}
