import type { ReglasFiscales } from "./tipos";
import { aCentavos, aMilesimas, dividirRedondeando } from "./dinero";

export interface LineaEntrada {
  descripcion: string;
  cantidad: number | string;
  precio: number | string;
  descuento?: number | string;
  impuesto: string;
  cargos?: string[];
}

export interface LineaCalculada {
  bruto: number; // centavos
  descuento: number;
  base: number;
  impuesto: number;
  cargos: { codigo: string; monto: number }[];
  total: number;
}

export interface TotalesDocumento {
  /** Suma de cantidad × precio, antes de descuentos (centavos). */
  subtotal: number;
  descuentos: number;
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

export function calcularLinea(linea: LineaEntrada, reglas: ReglasFiscales): LineaCalculada {
  const imp = reglas.impuestos.find((i) => i.codigo === linea.impuesto);
  if (!imp) throw new ErrorCalculo(`Impuesto "${linea.impuesto}" no existe en reglas ${reglas.version}`);
  const cantidad = aMilesimas(linea.cantidad);
  const precio = aCentavos(linea.precio);
  if (precio < 0) throw new ErrorCalculo("El precio no puede ser negativo");
  const bruto = dividirRedondeando(precio * cantidad, 1000);
  const descuento = aCentavos(linea.descuento ?? 0);
  if (descuento < 0) throw new ErrorCalculo("El descuento no puede ser negativo");
  if (descuento > bruto) throw new ErrorCalculo(`El descuento de "${linea.descripcion}" es mayor que el importe`);
  const base = bruto - descuento;
  const impuesto = dividirRedondeando(base * imp.tasaBp, 10000);
  const cargos = (linea.cargos ?? []).map((codigo) => {
    const c = reglas.cargosAdicionales.find((x) => x.codigo === codigo);
    if (!c) throw new ErrorCalculo(`Cargo "${codigo}" no existe en reglas ${reglas.version}`);
    return { codigo, monto: dividirRedondeando(base * c.tasaBp, 10000) };
  });
  const total = base + impuesto + cargos.reduce((s, c) => s + c.monto, 0);
  return { bruto, descuento, base, impuesto, cargos, total };
}

/** Calcula todos los totales. El ISV se redondea por línea (reglas.redondeo.nivel = "linea"). */
export function calcularTotales(lineas: LineaEntrada[], reglas: ReglasFiscales): TotalesDocumento {
  const bases: Record<string, number> = {};
  const impuestos: Record<string, number> = {};
  const cargos: Record<string, number> = {};
  for (const i of reglas.impuestos) {
    bases[i.codigo] = 0;
    if (i.tasaBp > 0) impuestos[i.codigo] = 0;
  }
  let subtotal = 0;
  let descuentos = 0;
  const calculadas = lineas.map((l) => {
    const c = calcularLinea(l, reglas);
    subtotal += c.bruto;
    descuentos += c.descuento;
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
    bases,
    impuestos,
    cargos,
    totalImpuestos,
    total: totalBases + totalImpuestos + totalCargos,
    lineas: calculadas,
  };
}
