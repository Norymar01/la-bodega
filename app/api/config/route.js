import { NextResponse } from "next/server";
import { readDb, writeDb, r2 } from "@/lib/db";

export async function GET() {
  try {
    const db = readDb();
    return NextResponse.json(db.config);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al leer configuración" },
      { status: 400 }
    );
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    const db = readDb();

    const numericFields = [
      "tasaBCV",
      "tasaBinance",
      "tasaEuro",
      "ivaPct",
      "porcentajeDiezmo",
      "proximaFactura",
      "comisionDebito",
      "comisionPagoMovil",
      "comisionFijaBs",
      "limiteGlobalFiado",
      "blindajeRango",
      "blindajeEditable",
    ];

    const updated = { ...db.config, ...body };
    for (const key of numericFields) {
      if (body[key] !== undefined) {
        updated[key] = key === "proximaFactura"
          ? Math.max(1, parseInt(body[key], 10) || 1)
          : r2(body[key]);
      }
    }

    db.config = updated;
    writeDb(db);
    return NextResponse.json(db.config);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al guardar configuración" },
      { status: 400 }
    );
  }
}
