import { NextResponse } from "next/server";
import { readDb, r2 } from "@/lib/db";

export async function GET() {
  try {
    const db = readDb();
    const ventasProcesadas = db.ventas.filter(
      (v) => v.estadoVenta === "PROCESADA"
    );

    const ingresosUSD = r2(
      ventasProcesadas.reduce((acc, v) => acc + (parseFloat(v.totalUSD) || 0), 0)
    );
    const cppTotal = r2(
      ventasProcesadas.reduce(
        (acc, v) => acc + (parseFloat(v.costoTotalVentaCPP) || 0),
        0
      )
    );
    const egresosUSD = r2(
      db.gastos.reduce((acc, g) => acc + (parseFloat(g.montoUSD) || 0), 0)
    );

    const gananciaBruta = r2(ingresosUSD - cppTotal);
    const gananciaNetaUSD = r2(gananciaBruta - egresosUSD);
    const margenNetaPorcentaje =
      ingresosUSD > 0 ? r2((gananciaNetaUSD / ingresosUSD) * 100) : 0;

    return NextResponse.json({
      ingresosUSD,
      egresosUSD,
      gananciaNetaUSD,
      margenNetaPorcentaje,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al calcular salud financiera" },
      { status: 400 }
    );
  }
}
