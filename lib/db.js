import fs from "fs";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "db.json");

export const DEFAULT_DB = {
  config: {
    nombreEmpresa: "LA BODEGA",
    rif: "J-00000000",
    direccion: "Barinas, Venezuela",
    tasaBCV: 0,
    tasaBinance: 0,
    tasaEuro: 0,
    tasaDefecto: "BINANCE",
    ivaPct: 0.16,
    diezmoActivo: false,
    porcentajeDiezmo: 0.1,
    pinAdmin: "1234",
    proximaFactura: 1,
    correoContador: "",
    comisionDebito: 2.5,
    comisionPagoMovil: 0.3,
    comisionFijaBs: 15,
    fiadoActivo: false,
    limiteGlobalFiado: 0,
    modoBlindaje: "RANGO",
    blindajeRango: 5,
    blindajeEditable: 5,
    correoAutoActivo: false,
  },
  productos: [],
  ventas: [],
  gastos: [],
  cuentasPorCobrar: [],
  movimientosFiado: [],
  bascula: { token: "", ultimoPeso: 0, producto: "", timestamp: "" },
};

export function r2(n) {
  return Math.round((parseFloat(n) || 0) * 100) / 100;
}

export function fmtBs(n) {
  const num = r2(n);
  return num.toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function tasaActiva(config) {
  if (!config) return 0;
  const tipo = (config.tasaDefecto || "BINANCE").toUpperCase();
  if (tipo === "BCV") return r2(config.tasaBCV);
  if (tipo === "EURO") return r2(config.tasaEuro);
  return r2(config.tasaBinance);
}

export function nuevaId(prefijo) {
  const ts = String(Date.now()).slice(-6);
  const rand = Math.floor(10 + Math.random() * 90);
  return `${prefijo}-${ts}${rand}`;
}

export function readDb() {
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), "utf8");
      return JSON.parse(JSON.stringify(DEFAULT_DB));
    }
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_DB,
      ...parsed,
      config: { ...DEFAULT_DB.config, ...(parsed.config || {}) },
      bascula: { ...DEFAULT_DB.bascula, ...(parsed.bascula || {}) },
    };
  } catch (err) {
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
}

export function writeDb(data) {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf8");
  return data;
}

export function calcularPreciosProducto(input, config) {
  const tasa = tasaActiva(config);
  const costoBultoUSD = parseFloat(input.costoBultoUSD) || 0;
  const unidadesBulto = parseFloat(input.unidadesBulto) || 0;
  const costoUSD = parseFloat(input.costoUSD) || 0;

  let costoBaseUSD = 1.0;
  if (costoBultoUSD > 0 && unidadesBulto > 1) {
    costoBaseUSD = r2(costoBultoUSD / unidadesBulto);
  } else if (costoUSD > 0) {
    costoBaseUSD = r2(costoUSD);
  } else {
    costoBaseUSD = 1.0;
  }

  const margen = parseFloat(input.margen) || 0;
  const modoPrecio = (input.modoPrecio || "AUTO").toUpperCase();
  let pvpUSD = 0;
  let pvpBs = 0;

  if (modoPrecio === "MANUAL_USD") {
    pvpUSD = r2(input.pvpUSDManual);
    pvpBs = r2(pvpUSD * tasa);
  } else if (modoPrecio === "MANUAL_BS") {
    pvpBs = r2(input.pvpBsManual);
    pvpUSD = tasa > 0 ? r2(pvpBs / tasa) : 0;
  } else {
    pvpUSD = r2(costoBaseUSD * (1 + margen / 100));
    pvpBs = r2(pvpUSD * tasa);
  }

  const comDebitoRaw = parseFloat(config.comisionDebito) || 0;
  const comDebito = comDebitoRaw >= 100 ? 0 : comDebitoRaw;
  const comPagoMovil = parseFloat(config.comisionPagoMovil) || 0;
  const comFijaBs = parseFloat(config.comisionFijaBs) || 0;

  let factor = 0;
  const modoBlindaje = (config.modoBlindaje || "RANGO").toUpperCase();
  if (modoBlindaje === "EDITABLE") {
    factor = parseFloat(config.blindajeEditable) || 0;
  } else if (modoBlindaje === "AUTOMATICO") {
    factor = (comDebito + comPagoMovil) / 2 + 2;
  } else {
    factor = parseFloat(config.blindajeRango) || 0;
  }

  const costoConFactor = costoBaseUSD * (1 + factor / 100);
  const divisor = 1 - comDebito / 100;
  const baseBlindada = divisor > 0 ? costoConFactor / divisor : costoConFactor;
  const extraFijoUSD = tasa > 0 ? comFijaBs / tasa : 0;
  const pvpBlindadoUSD = r2(baseBlindada + extraFijoUSD);
  const pvpBlindadoBs = r2(pvpBlindadoUSD * tasa);

  return {
    costoBaseUSD,
    pvpUSD,
    pvpBs,
    pvpBlindadoUSD,
    pvpBlindadoBs,
  };
}

export function calcularEstadoStock(producto) {
  const stock = parseFloat(producto.stock) || 0;
  const stockMinimo = parseFloat(producto.stockMinimo) || 0;

  if (stock < 0) return "SOBREVENTA";
  if (stock === 0) return "AGOTADO";
  if (stock <= stockMinimo) return "REABASTECER";

  if (producto.fechaUltimaVenta) {
    const ultima = new Date(producto.fechaUltimaVenta).getTime();
    if (!Number.isNaN(ultima)) {
      const diasSinVenta = Math.floor((Date.now() - ultima) / (1000 * 60 * 60 * 24));
      if (diasSinVenta >= 90) return "MUERTO";
      if (diasSinVenta >= 30) return "LENTO";
    }
  }

  return "OK";
}
