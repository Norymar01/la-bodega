import "./globals.css";

export const metadata = {
  title: "LA BODEGA — Sistema de Gestión Comercial y Facturación SENIAT",
  description: "POS, Inventario, Cuentas por Cobrar y Contabilidad para comercios en Venezuela",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
