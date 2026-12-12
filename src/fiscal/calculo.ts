import type { ReglasFiscales } from "./tipos";
import { aCentavos, aMilesimas, dividirRedondeando } from "./dinero";

export interface LineaEntrada {
  descripcion: string;
  cantidad: number | string;
  precio: number | string;
  descuento?: number | string;
  impuesto: string;
  cargos?: string[];
  /** Si el descuento de ley del documento aplica a esta línea (por defecto sí). */
  aplicaDescuentoLegal?: boolean;
}

/**
 * Descuento de ley ya resuelto para la fecha (lo produce src/descuentos).
 * El motor no conoce porcentajes: sólo aplica lo que recibe.
 */
export interface DescuentoAplicableCalculo {
  codigo: string;
  aplicaA: "base" | "isv";
  porcentajeBp?: number;
  montoCentavos?: number;
  topeCentavos?: number;
}

export interface LineaCalculada {
  bruto: number; // centavos
  descuento: number; // comercial
  descuentoLegal: number; // de ley (sobre base o sobre ISV según aplicaA)
  base: number;
  impuesto: number;
  cargos: { codigo: string; monto: number }[];
  total: number;
}

export interface TotalesDocumento {
  /** Suma de cantidad × precio, antes de descuentos (centavos). */
  subtotal: number;
  /** Descuentos comerciales. */
  descuentos: number;
  /** Descuentos de ley (adulto mayor, discapacidad…). */
  descuentosLegales?: number;
  /** Base por código de impuesto (ISV15, ISV18, EXENTO, EXONERADO, ...). */
  bases: Record<string, number>;
  /** Impuesto por código (sólo los que generan impuesto). */
  impuestos: Record<string, number>;
  cargos: Record<string, number>;
  totalImpuestos: number;
  total: number;
  lineas: LineaCalculada[];
}

export class ErrorCalculo extends Error {}

interface Parcial {
  bruto: number;
  descuento: number;
  base0: number;
  tasaBp: number;
  impuesto0: number;
}

function parcial(linea: LineaEntrada, reglas: ReglasFiscales): Parcial {
  const imp = reglas.impuestos.find((i) => i.codigo === linea.impuesto);
  if (!imp) throw new ErrorCalculo(`Impuesto "${linea.impuesto}" no existe en reglas ${reglas.version}`);
  const cantidad = aMilesimas(linea.cantidad);
  const precio = aCentavos(linea.precio);
  if (precio < 0) throw new ErrorCalculo("El precio no puede ser negativo");
  const bruto = dividirRedondeando(precio * cantidad, 1000);
  const descuento = aCentavos(linea.descuento ?? 0);
  if (descuento < 0) throw new ErrorCalculo("El descuento no puede ser negativo");
  if (descuento > bruto) throw new ErrorCalculo(`El descuento de "${linea.descripcion}" es mayor que el importe`);
  const base0 = bruto - descuento;
  return { bruto, descuento, base0, tasaBp: imp.tasaBp, impuesto0: dividirRedondeando(base0 * imp.tasaBp, 10000) };
}

function cerrarLinea(linea: LineaEntrada, p: Parcial, descuentoLegal: number, aplicaA: "base" | "isv", reglas: ReglasFiscales): LineaCalculada {
  const base = aplicaA === "base" ? p.base0 - descuentoLegal : p.base0;
  const impuesto = aplicaA === "base" ? dividirRedondeando(base * p.tasaBp, 10000) : p.impuesto0 - descuentoLegal;
  const cargos = (linea.cargos ?? []).map((codigo) => {
    const c = reglas.cargosAdicionales.find((x) => x.codigo === codigo);
    if (!c) throw new ErrorCalculo(`Cargo "${codigo}" no existe en reglas ${reglas.version}`);
    return { codigo, monto: dividirRedondeando(base * c.tasaBp, 10000) };
  });
  const total = base + impuesto + cargos.reduce((s, c) => s + c.monto, 0);
  return { bruto: p.bruto, descuento: p.descuento, descuentoLegal, base, impuesto, cargos, total };
}

export function calcularLinea(linea: LineaEntrada, reglas: ReglasFiscales): LineaCalculada {
  return cerrarLinea(linea, parcial(linea, reglas), 0, "base", reglas);
}

/**
 * Reparte el descuento de ley entre las líneas a las que aplica, respetando
 * el tope por documento (se agota en el orden de las líneas).
 */
function descuentosLegalesPorLinea(lineas: LineaEntrada[], parciales: Parcial[], d?: DescuentoAplicableCalculo): number[] {
  const out = lineas.map(() => 0);
  if (!d) return out;
  let restante = d.topeCentavos ?? Number.POSITIVE_INFINITY;
  let montoFijo = d.montoCentavos ?? 0;
  lineas.forEach((l, i) => {
    if (l.aplicaDescuentoLegal === false || restante <= 0) return;
    const sobre = d.aplicaA === "base" ? parciales[i].base0 : parciales[i].impuesto0;
    let x: number;
    if (d.porcentajeBp !== undefined) x = dividirRedondeando(sobre * d.porcentajeBp, 10000);
    else {
      x = Math.min(montoFijo, sobre);
      montoFijo -= x;
    }
    x = Math.min(x, restante, sobre);
    restante -= x;
    out[i] = x;
  });
  return out;
}

/**
 * Calcula todos los totales. Orden: bruto − descuento comercial − descuento de
 * ley (si aplica a la base) = base; ISV sobre la base, redondeado por línea
 * (Ley ISV arts. 3 y 9).
 */
export function calcularTotales(
  lineas: LineaEntrada[],
  reglas: ReglasFiscales,
  opciones: { descuentoLegal?: DescuentoAplicableCalculo } = {},
): TotalesDocumento {
  const bases: Record<string, number> = {};
  const impuestos: Record<string, number> = {};
  const cargos: Record<string, number> = {};
  for (const i of reglas.impuestos) {
    bases[i.codigo] = 0;
    if (i.tasaBp > 0) impuestos[i.codigo] = 0;
  }
  const parciales = lineas.map((l) => parcial(l, reglas));
  const legales = descuentosLegalesPorLinea(lineas, parciales, opciones.descuentoLegal);
  const aplicaA = opciones.descuentoLegal?.aplicaA ?? "base";
  let subtotal = 0;
  let descuentos = 0;
  let descuentosLegales = 0;
  const calculadas = lineas.map((l, i) => {
    const c = cerrarLinea(l, parciales[i], legales[i], aplicaA, reglas);
    subtotal += c.bruto;
    descuentos += c.descuento;
    descuentosLegales += c.descuentoLegal;
    bases[l.impuesto] += c.base;
    if (l.impuesto in impuestos) impuestos[l.impuesto] += c.impuesto;
    for (const cg of c.cargos) cargos[cg.codigo] = (cargos[cg.codigo] ?? 0) + cg.monto;
    return c;
  });
  const totalImpuestos = Object.values(impuestos).reduce((s, v) => s + v, 0);
  const totalCargos = Object.values(cargos).reduce((s, v) => s + v, 0);
  const totalBases = Object.values(bases).reduce((s, v) => s + v, 0);
  return {
    subtotal,
    descuentos,
    descuentosLegales,
    bases,
    impuestos,
    cargos,
    totalImpuestos,
    total: totalBases + totalImpuestos + totalCargos,
    lineas: calculadas,
  };
}
