import { NextResponse } from "next/server";
import { readDb, writeDb, r2, tasaActiva, nuevaId } from "@/lib/db";

export async function GET() {
  try {
    const db = readDb();
    if (!db.config.fiadoActivo) {
      return NextResponse.json([]);
    }

    const tasa = tasaActiva(db.config);
    const cuentas = db.cuentasPorCobrar || [];
    const totalUSD = r2(
      cuentas.reduce((acc, c) => acc + (parseFloat(c.saldoUSD) || 0), 0)
    );
    const totalBs = r2(totalUSD * tasa);
    const cantClientes = cuentas.filter((c) => r2(c.saldoUSD) > 0).length;

    return NextResponse.json({
      cuentas,
      dineroEnLaCalle: {
        totalUSD,
        totalBs,
        cantClientes,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al consultar cuentas por cobrar" },
      { status: 400 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { rif, montoUSD, metodoPago = "Efectivo", notas = "" } = body;

    if (!rif || !rif.trim()) {
      return NextResponse.json(
        { error: "El RIF del cliente es obligatorio" },
        { status: 400 }
      );
    }

    const db = readDb();
    const rifClean = rif.trim().toUpperCase();
    const cuenta = db.cuentasPorCobrar.find(
      (c) => String(c.rif).toUpperCase() === rifClean
    );

    if (!cuenta) {
      return NextResponse.json(
        { error: `No existe cuenta por cobrar registrada para el RIF ${rifClean}` },
        { status: 404 }
      );
    }

    const abono = r2(montoUSD);
    if (abono <= 0 || abono > r2(cuenta.saldoUSD)) {
      return NextResponse.json(
        {
          error: `Monto inválido. Debe ser mayor a 0 y menor o igual al saldo ($${r2(
            cuenta.saldoUSD
          )})`,
        },
        { status: 400 }
      );
    }

    const ahora = new Date().toISOString();
    cuenta.saldoUSD = r2(cuenta.saldoUSD - abono);
    cuenta.disponibleUSD = r2(cuenta.limiteUSD - cuenta.saldoUSD);
    cuenta.ultimaActualizacion = ahora;

    const movimiento = {
      id: nuevaId("AB"),
      fecha: ahora,
      rif: rifClean,
      nombre: cuenta.nombre,
      tipo: "ABONO",
      montoUSD: abono,
      metodoPago,
      notas,
    };

    db.movimientosFiado.push(movimiento);
    writeDb(db);

    return NextResponse.json({
      exito: true,
      cuenta,
      movimiento,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al registrar abono" },
      { status: 400 }
    );
  }
}
