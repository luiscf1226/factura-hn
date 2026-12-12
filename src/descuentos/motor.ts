import type { Beneficiario, DescuentoAplicable, TipoDescuentoLegal } from "./tipos";

const CATEGORIAS = ["tercera-edad", "cuarta-edad", "jubilado", "discapacidad", "otro"];
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Valida un tipo de descuento (venga de la pantalla, de un JSON, de un CSV o de una API). */
export function validarTipoDescuento(t: Partial<TipoDescuentoLegal>): string[] {
  const e: string[] = [];
  const id = t.codigo || "(sin código)";
  if (!t.codigo || !/^[A-Z0-9_-]+$/i.test(t.codigo)) e.push(`${id}: código inválido (letras, números, guiones).`);
  if (!t.nombre?.trim()) e.push(`${id}: falta el nombre.`);
  if (!t.categoria || !CATEGORIAS.includes(t.categoria)) e.push(`${id}: categoría inválida (${CATEGORIAS.join(", ")}).`);
  if (!t.rubro?.trim()) e.push(`${id}: falta el rubro.`);
  const c = t.calculo;
  if (!c) e.push(`${id}: falta el cálculo (porcentaje o monto).`);
  else if (c.tipo === "porcentaje") {
    if (!Number.isInteger(c.porcentajeBp) || c.porcentajeBp <= 0 || c.porcentajeBp > 10000) e.push(`${id}: porcentaje fuera de 0–100 %.`);
    for (const v of c.variantes ?? []) {
      if (!v.dias.length || v.dias.some((d) => d < 0 || d > 6)) e.push(`${id}: variante con días inválidos.`);
      if (v.porcentajeBp <= 0 || v.porcentajeBp > 10000) e.push(`${id}: variante con porcentaje inválido.`);
    }
  } else if (c.tipo === "monto") {
    if (!Number.isInteger(c.montoCentavos) || c.montoCentavos <= 0) e.push(`${id}: monto inválido.`);
  } else e.push(`${id}: tipo de cálculo inválido.`);
  if (t.aplicaA !== "base" && t.aplicaA !== "isv") e.push(`${id}: "aplica a" debe ser base o isv.`);
  if (t.topeCentavos !== undefined && (!Number.isInteger(t.topeCentavos) || t.topeCentavos <= 0)) e.push(`${id}: tope inválido.`);
  if (!t.documentosRespaldo?.length) e.push(`${id}: indique al menos un documento de respaldo.`);
  if (!t.vigenteDesde || !FECHA.test(t.vigenteDesde)) e.push(`${id}: vigente desde inválido (AAAA-MM-DD).`);
  if (t.vigenteHasta && (!FECHA.test(t.vigenteHasta) || t.vigenteHasta < (t.vigenteDesde ?? ""))) e.push(`${id}: vigente hasta inválido.`);
  if (!t.baseLegal?.trim()) e.push(`${id}: falta la base legal.`);
  if (!t.estado || !["verificado", "verificar", "ejemplo"].includes(t.estado)) e.push(`${id}: estado inválido.`);
  if (t.deducibleRentaBp === undefined || t.deducibleRentaBp < 0 || t.deducibleRentaBp > 10000) e.push(`${id}: % deducible de renta inválido.`);
  return e;
}

export function validarCatalogo(tipos: Partial<TipoDescuentoLegal>[]): string[] {
  const e = tipos.flatMap(validarTipoDescuento);
  const vistos = new Set<string>();
  for (const t of tipos) {
    if (t.codigo && vistos.has(t.codigo)) e.push(`Código repetido: ${t.codigo}.`);
    if (t.codigo) vistos.add(t.codigo);
  }
  return e;
}

export function estaVigente(t: TipoDescuentoLegal, fecha: string): boolean {
  const d = fecha.slice(0, 10);
  return t.vigenteDesde <= d && (!t.vigenteHasta || d <= t.vigenteHasta);
}

export function diaSemana(fecha: string): number {
  return new Date(Date.UTC(+fecha.slice(0, 4), +fecha.slice(5, 7) - 1, +fecha.slice(8, 10))).getUTCDay();
}

/** Porcentaje (bp) que aplica en una fecha, considerando variantes por día. */
export function porcentajeEnFecha(t: TipoDescuentoLegal, fecha: string): number | undefined {
  if (t.calculo.tipo !== "porcentaje") return undefined;
  const dia = diaSemana(fecha);
  const v = t.calculo.variantes?.find((x) => x.dias.includes(dia));
  return v ? v.porcentajeBp : t.calculo.porcentajeBp;
}

/** Convierte la configuración en lo que necesita el cálculo, para la fecha de emisión. */
export function resolverAplicable(t: TipoDescuentoLegal, fecha: string): DescuentoAplicable {
  if (!estaVigente(t, fecha)) throw new Error(`El descuento "${t.nombre}" no está vigente el ${fecha.slice(0, 10)}.`);
  return {
    codigo: t.codigo,
    nombre: t.nombre,
    aplicaA: t.aplicaA,
    porcentajeBp: porcentajeEnFecha(t, fecha),
    montoCentavos: t.calculo.tipo === "monto" ? t.calculo.montoCentavos : undefined,
    topeCentavos: t.topeCentavos,
  };
}

export function validarBeneficiario(t: TipoDescuentoLegal, b: Partial<Beneficiario> | undefined): string[] {
  const e: string[] = [];
  if (!b?.nombre?.trim()) e.push("Descuento de ley: falta el nombre del beneficiario.");
  if (!b?.tipoDocumento || !t.documentosRespaldo.includes(b.tipoDocumento))
    e.push(`Descuento de ley: el documento de respaldo debe ser ${t.documentosRespaldo.join(" o ")}.`);
  if (!b?.numeroDocumento?.trim()) e.push("Descuento de ley: falta el número del documento del beneficiario.");
  return e;
}

export function etiquetaCalculo(t: TipoDescuentoLegal): string {
  if (t.calculo.tipo === "monto") return `L ${(t.calculo.montoCentavos / 100).toFixed(2)}`;
  const base = `${t.calculo.porcentajeBp / 100} %`;
  const v = t.calculo.variantes;
  return v?.length ? v.map((x) => `${x.porcentajeBp / 100} % ${x.etiqueta}`).join(" · ") : base;
}
