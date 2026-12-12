import type { TipoDescuentoLegal } from "./tipos";
import { validarCatalogo } from "./motor";

/**
 * Adaptadores de carga de descuentos. Cualquier origen (archivo JSON, CSV o
 * una API de SEDESOL/SAR en el futuro) implementa `FuenteDescuentos` y
 * devuelve tipos validados. La pantalla de administración no sabe de dónde
 * vienen.
 */
export interface FuenteDescuentos {
  readonly origen: "json" | "csv" | "api";
  readonly procedencia: string;
  cargar(): Promise<TipoDescuentoLegal[]>;
}

export class ErrorImportacion extends Error {
  constructor(public readonly errores: string[]) {
    super(errores.slice(0, 5).join(" "));
  }
}

function validarOFallar(tipos: Partial<TipoDescuentoLegal>[]): TipoDescuentoLegal[] {
  if (!Array.isArray(tipos) || tipos.length === 0) throw new ErrorImportacion(["El archivo no trae tipos de descuento."]);
  const e = validarCatalogo(tipos);
  if (e.length) throw new ErrorImportacion(e);
  return tipos as TipoDescuentoLegal[];
}

/** JSON: un arreglo de tipos o un objeto `{ tipos: [...] }` (formato de exportación). */
export class FuenteJson implements FuenteDescuentos {
  readonly origen = "json" as const;
  constructor(
    private readonly texto: string,
    readonly procedencia = "archivo JSON",
  ) {}
  async cargar() {
    let datos: unknown;
    try {
      datos = JSON.parse(this.texto);
    } catch {
      throw new ErrorImportacion(["El JSON no es válido."]);
    }
    const tipos = Array.isArray(datos) ? datos : (datos as { tipos?: unknown })?.tipos;
    return validarOFallar(tipos as Partial<TipoDescuentoLegal>[]);
  }
}

export const COLUMNAS_CSV = [
  "codigo",
  "nombre",
  "categoria",
  "rubro",
  "tipo_calculo",
  "valor",
  "variantes",
  "aplica_a",
  "tope",
  "documentos_respaldo",
  "respaldo_adicional",
  "vigente_desde",
  "vigente_hasta",
  "base_legal",
  "fuente",
  "estado",
  "deducible_renta_pct",
  "nota",
] as const;

/** Parser CSV mínimo con comillas dobles (RFC 4180). Acepta "," o ";" como separador. */
export function parsearCsv(texto: string): string[][] {
  const limpio = texto.replace(/^﻿/, "");
  const primera = limpio.split(/\r?\n/, 1)[0] ?? "";
  const sep = (primera.match(/;/g)?.length ?? 0) > (primera.match(/,/g)?.length ?? 0) ? ";" : ",";
  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = "";
  let comillas = false;
  for (let i = 0; i < limpio.length; i++) {
    const ch = limpio[i];
    if (comillas) {
      if (ch === '"' && limpio[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (ch === '"') comillas = false;
      else campo += ch;
    } else if (ch === '"') comillas = true;
    else if (ch === sep) {
      fila.push(campo);
      campo = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && limpio[i + 1] === "\n") i++;
      fila.push(campo);
      if (fila.some((c) => c.trim() !== "")) filas.push(fila);
      fila = [];
      campo = "";
    } else campo += ch;
  }
  fila.push(campo);
  if (fila.some((c) => c.trim() !== "")) filas.push(fila);
  return filas;
}

const num = (s: string) => Number(s.replace(/,/g, "").trim());

/** variantes: "1-5:30|0,6:20" (días:porcentaje, rangos con guion). */
function parsearVariantes(s: string) {
  if (!s.trim()) return undefined;
  return s.split("|").map((parte) => {
    const [diasTxt, pctTxt] = parte.split(":");
    const dias = diasTxt.split(",").flatMap((d) => {
      const [a, b] = d.split("-").map(Number);
      return b === undefined ? [a] : Array.from({ length: b - a + 1 }, (_, i) => a + i);
    });
    return { dias, porcentajeBp: Math.round(num(pctTxt) * 100), etiqueta: diasTxt };
  });
}

export function filaCsvATipo(f: Record<string, string>): Partial<TipoDescuentoLegal> {
  const tipoCalc = (f.tipo_calculo || "porcentaje").trim();
  return {
    codigo: f.codigo?.trim(),
    nombre: f.nombre?.trim(),
    categoria: f.categoria?.trim() as TipoDescuentoLegal["categoria"],
    rubro: f.rubro?.trim(),
    calculo:
      tipoCalc === "monto"
        ? { tipo: "monto", montoCentavos: Math.round(num(f.valor) * 100) }
        : { tipo: "porcentaje", porcentajeBp: Math.round(num(f.valor) * 100), variantes: parsearVariantes(f.variantes ?? "") },
    aplicaA: (f.aplica_a?.trim() || "base") as TipoDescuentoLegal["aplicaA"],
    topeCentavos: f.tope?.trim() ? Math.round(num(f.tope) * 100) : undefined,
    documentosRespaldo: (f.documentos_respaldo ?? "")
      .split("|")
      .map((x) => x.trim())
      .filter(Boolean),
    respaldoAdicional: f.respaldo_adicional?.trim() || undefined,
    vigenteDesde: f.vigente_desde?.trim(),
    vigenteHasta: f.vigente_hasta?.trim() || undefined,
    baseLegal: f.base_legal?.trim(),
    fuente: f.fuente?.trim() ?? "",
    estado: (f.estado?.trim() || "verificar") as TipoDescuentoLegal["estado"],
    deducibleRentaBp: Math.round(num(f.deducible_renta_pct || "0") * 100),
    nota: f.nota?.trim() || undefined,
  };
}

export class FuenteCsv implements FuenteDescuentos {
  readonly origen = "csv" as const;
  constructor(
    private readonly texto: string,
    readonly procedencia = "archivo CSV",
  ) {}
  async cargar() {
    const filas = parsearCsv(this.texto);
    if (filas.length < 2) throw new ErrorImportacion(["El CSV necesita encabezado y al menos una fila."]);
    const enc = filas[0].map((h) => h.trim().toLowerCase());
    const faltan = ["codigo", "nombre", "categoria", "valor", "vigente_desde"].filter((c) => !enc.includes(c));
    if (faltan.length) throw new ErrorImportacion([`Faltan columnas: ${faltan.join(", ")}.`]);
    const tipos = filas.slice(1).map((f) => filaCsvATipo(Object.fromEntries(enc.map((h, i) => [h, f[i] ?? ""]))));
    return validarOFallar(tipos);
  }
}

/**
 * Adaptador para una API futura (SEDESOL, SAR o un servicio propio). Espera
 * JSON con el mismo formato que la exportación. `fetchFn` es inyectable para
 * pruebas o para agregar autenticación.
 */
export class FuenteApi implements FuenteDescuentos {
  readonly origen = "api" as const;
  constructor(
    readonly procedencia: string,
    private readonly fetchFn: typeof fetch = (...a) => fetch(...a),
  ) {}
  async cargar() {
    const r = await this.fetchFn(this.procedencia, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new ErrorImportacion([`La API respondió ${r.status}.`]);
    return new FuenteJson(await r.text(), this.procedencia).cargar();
  }
}

const esc = (v: unknown) => {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function tiposACsv(tipos: TipoDescuentoLegal[]): string {
  const filas = tipos.map((t) => {
    const c = t.calculo;
    const variantes =
      c.tipo === "porcentaje" && c.variantes?.length ? c.variantes.map((v) => `${v.dias.join(",")}:${v.porcentajeBp / 100}`).join("|") : "";
    const fila: Record<(typeof COLUMNAS_CSV)[number], unknown> = {
      codigo: t.codigo,
      nombre: t.nombre,
      categoria: t.categoria,
      rubro: t.rubro,
      tipo_calculo: c.tipo,
      valor: c.tipo === "monto" ? c.montoCentavos / 100 : c.porcentajeBp / 100,
      variantes,
      aplica_a: t.aplicaA,
      tope: t.topeCentavos !== undefined ? t.topeCentavos / 100 : "",
      documentos_respaldo: t.documentosRespaldo.join("|"),
      respaldo_adicional: t.respaldoAdicional,
      vigente_desde: t.vigenteDesde,
      vigente_hasta: t.vigenteHasta,
      base_legal: t.baseLegal,
      fuente: t.fuente,
      estado: t.estado,
      deducible_renta_pct: t.deducibleRentaBp / 100,
      nota: t.nota,
    };
    return COLUMNAS_CSV.map((k) => esc(fila[k])).join(",");
  });
  return [COLUMNAS_CSV.join(","), ...filas].join("\n");
}
