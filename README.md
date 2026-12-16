# LA BODEGA

Sistema integral de gestión comercial, punto de venta (POS), facturación, inventario, control de fiados y contabilidad básica diseñado para pequeños comercios en Venezuela bajo normativa SENIAT.

## Stack Tecnológico

- **Framework:** Next.js 14 (App Router, JavaScript puro)
- **Estilos:** TailwindCSS
- **Base de Datos:** Archivo JSON local (`data/db.json`) sin dependencias externas obligatorias

## Instalación y Ejecución Local

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
3. Abrir en el navegador: `http://localhost:3000`

## Despliegue en Vercel

1. Crea un repositorio nuevo en GitHub (`tu-usuario/la-bodega`).
2. Sube el proyecto a la rama `main`:
   ```bash
   git init
   git add .
   git commit -m "Versión inicial LA BODEGA"
   git branch -M main
   git remote add origin https://github.com/tu-usuario/la-bodega.git
   git push -u origin main
   ```
3. Ingresa a [Vercel](https://vercel.com) e importa el repositorio `tu-usuario/la-bodega`.
4. Selecciona **Detección automática** de framework (Next.js), rama `main` y haz clic en **Deploy** (no requiere variables de entorno).

## Credenciales por Defecto

- **PIN Administrador:** `1234` (utilizado para anular ventas y eliminar productos; editable en Configuración).

## Nota sobre Persistencia de Datos

En entornos serverless como Vercel, el sistema de archivos local (`data/db.json`) es efímero y se reinicia tras cada despliegue o inactividad de la instancia. Para uso en producción con persistencia permanente se recomienda migrar la capa `lib/db.js` a **Supabase** (PostgreSQL).
