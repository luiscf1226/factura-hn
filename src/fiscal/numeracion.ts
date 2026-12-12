import type { ReglasFiscales } from "./tipos";

export interface PartesNumero {
  establecimiento: string;
  puntoEmision: string;
  tipoDocumento: string;
  correlativo: number;
}

function longitud(reglas: ReglasFiscales, clave: string): number {
  const s = reglas.numeracion.segmentos.find((x) => x.clave === clave);
  if (!s) throw new Error(`Segmento ${clave} no definido`);
  return s.longitud;
}

export function maxCorrelativo(reglas: ReglasFiscales): number {
  return 10 ** longitud(reglas, "correlativo") - 1;
}

function validarSegmento(reglas: ReglasFiscales, clave: string, valor: string, nombre: string) {
  const l = longitud(reglas, clave);
  if (!new RegExp(`^\\d{${l}}$`).test(valor)) throw new Error(`${nombre} debe tener ${l} dígitos`);
}

/** Formatea p. ej. 000-001-01-00000001 según los segmentos de las reglas. */
export function formatearNumero(p: PartesNumero, reglas: ReglasFiscales): string {
  validarSegmento(reglas, "establecimiento", p.establecimiento, "El establecimiento");
  validarSegmento(reglas, "puntoEmision", p.puntoEmision, "El punto de emisión");
  validarSegmento(reglas, "tipoDocumento", p.tipoDocumento, "El tipo de documento");
  const lc = longitud(reglas, "correlativo");
  if (!Number.isInteger(p.correlativo) || p.correlativo < 1 || p.correlativo > maxCorrelativo(reglas)) {
    throw new Error(`El correlativo debe estar entre 1 y ${maxCorrelativo(reglas)}`);
  }
  const valores: Record<string, string> = {
    establecimiento: p.establecimiento,
    puntoEmision: p.puntoEmision,
    tipoDocumento: p.tipoDocumento,
    correlativo: p.correlativo.toString().padStart(lc, "0"),
  };
  return reglas.numeracion.segmentos.map((s) => valores[s.clave]).join(reglas.numeracion.separador);
}

export function patronNumero(reglas: ReglasFiscales): RegExp {
  const sep = reglas.numeracion.separador.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
  return new RegExp(`^${reglas.numeracion.segmentos.map((s) => `(\\d{${s.longitud}})`).join(sep)}$`);
}

export function esNumeroValido(numero: string, reglas: ReglasFiscales): boolean {
  const m = patronNumero(reglas).exec(numero.trim());
  if (!m) return false;
  const corr = Number(m[reglas.numeracion.segmentos.findIndex((s) => s.clave === "correlativo") + 1]);
  return corr >= 1;
}

export function parsearNumero(numero: string, reglas: ReglasFiscales): PartesNumero {
  const m = patronNumero(reglas).exec(numero.trim());
  if (!m) throw new Error(`Número inválido: "${numero}". Formato esperado ${reglas.numeracion.ejemplo}`);
  const out: Record<string, string> = {};
  reglas.numeracion.segmentos.forEach((s, i) => (out[s.clave] = m[i + 1]));
  return {
    establecimiento: out.establecimiento,
    puntoEmision: out.puntoEmision,
    tipoDocumento: out.tipoDocumento,
    correlativo: Number(out.correlativo),
  };
}

/** Normaliza un RTN quitando guiones/espacios. */
export function normalizarRtn(rtn: string): string {
  return rtn.replace(/[\s-]/g, "");
}

export function validarRtn(rtn: string, reglas: ReglasFiscales): string | null {
  const n = normalizarRtn(rtn);
  if (!reglas.rtn.patron.test(n)) return `El RTN debe tener ${reglas.rtn.longitud} dígitos numéricos`;
  return null;
}

export function normalizarCai(cai: string): string {
  return cai.trim().toUpperCase();
}

/** Error si el CAI está vacío o tiene caracteres no permitidos. */
export function validarCai(cai: string, reglas: ReglasFiscales): string | null {
  const c = normalizarCai(cai);
  if (c.length < 8 || !reglas.cai.patronMinimo.test(c)) return "CAI inválido: use letras, números y guiones, tal como lo emitió el SAR";
  return null;
}

/** Advertencia (no bloquea) si el CAI no tiene el formato habitual 6-6-6-6-6-2. */
export function advertenciaCai(cai: string, reglas: ReglasFiscales): string | null {
  if (validarCai(cai, reglas)) return null;
  if (!reglas.cai.patron.test(normalizarCai(cai))) return `El CAI no tiene el formato habitual (${reglas.cai.ejemplo}). Revíselo contra la autorización del SAR.`;
  return null;
}
