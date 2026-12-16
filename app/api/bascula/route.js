import { NextResponse } from "next/server";
import { readDb, writeDb, r2 } from "@/lib/db";

export async function GET() {
  try {
    const db = readDb();
    return NextResponse.json(db.bascula);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al leer báscula" },
      { status: 400 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { token = "", peso = 0, producto = "" } = body;
    const db = readDb();

    if (db.bascula.token && token !== db.bascula.token) {
      return NextResponse.json(
        { error: "Token de báscula no autorizado" },
        { status: 403 }
      );
    }

    db.bascula = {
      ...db.bascula,
      ultimoPeso: r2(peso),
      producto: String(producto || ""),
      timestamp: new Date().toISOString(),
    };

    writeDb(db);
    return NextResponse.json({ exito: true, bascula: db.bascula });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al actualizar báscula" },
      { status: 400 }
    );
  }
}
