import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function DELETE(request, { params }) {
  try {
    const { searchParams } = new URL(request.url);
    const pin = searchParams.get("pin") || "";
    const db = readDb();

    if (pin !== String(db.config.pinAdmin)) {
      return NextResponse.json(
        { error: "PIN de administrador inválido" },
        { status: 403 }
      );
    }

    const { id } = params;
    const index = db.productos.findIndex((p) => p.id === id);
    if (index === -1) {
      return NextResponse.json(
        { error: "Producto no encontrado" },
        { status: 404 }
      );
    }

    const [eliminado] = db.productos.splice(index, 1);
    writeDb(db);

    return NextResponse.json({ exito: true, eliminado });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Error al eliminar producto" },
      { status: 400 }
    );
  }
}
