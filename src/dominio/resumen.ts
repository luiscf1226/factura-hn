import type { DocumentoFiscal, Talonario } from "./tipos";
import { reglasPorVersion } from "@/fiscal/reglas";
import { estadoTalonario, type EstadoTalonario } from "@/fiscal/talonario";

export interface ResumenMes {
  mes: string; // YYYY-MM
  documentos: number;
  porTipo: Record<string, number>;
  /** Ventas netas (facturas + notas de débito − notas de crédito), sin ISV. */
  ventasNetas: number;
  totalFacturado: number;
  bases: Record<string, number>;
  impuestos: Record<string, number>;
  cargos: Record<string, number>;
  /** Descuentos de ley concedidos en el mes. */
  descuentosLegales: number;
  /** Parte deducible de la renta bruta (50 % adulto mayor, 100 % discapacidad, según configuración). */
  deducibleRenta: number;
}

/** Resume los documentos de un mes. Las notas de crédito restan (signoVentas de las reglas). */
export function resumenMes(documentos: DocumentoFiscal[], mes: string): ResumenMes {
  const r: ResumenMes = { mes, documentos: 0, porTipo: {}, ventasNetas: 0, totalFacturado: 0, bases: {}, impuestos: {}, cargos: {}, descuentosLegales: 0, deducibleRenta: 0 };
  for (const d of documentos) {
    if (!d.fechaEmision.startsWith(mes) || d.estado !== "emitido") continue;
    const reglas = reglasPorVersion(d.reglasVersion);
    const tipo = reglas.tiposDocumento.find((t) => t.codigo === d.tipoDocumento);
    const signo = tipo?.signoVentas ?? 1;
    r.documentos++;
    r.porTipo[d.tipoDocumento] = (r.porTipo[d.tipoDocumento] ?? 0) + 1;
    r.totalFacturado += signo * d.totales.total;
    for (const [k, v] of Object.entries(d.totales.bases)) {
      r.bases[k] = (r.bases[k] ?? 0) + signo * v;
      r.ventasNetas += signo * v;
    }
    for (const [k, v] of Object.entries(d.totales.impuestos)) r.impuestos[k] = (r.impuestos[k] ?? 0) + signo * v;
    for (const [k, v] of Object.entries(d.totales.cargos)) r.cargos[k] = (r.cargos[k] ?? 0) + signo * v;
    if (d.descuentoLegal) {
      r.descuentosLegales += d.descuentoLegal.monto;
      r.deducibleRenta += d.descuentoLegal.deducibleRenta;
    }
  }
  return r;
}

export function alertasTalonarios(talonarios: Talonario[], hoy: string): { talonario: Talonario; estado: EstadoTalonario }[] {
  return talonarios
    .map((t) => ({ talonario: t, estado: estadoTalonario(t, hoy) }))
    .filter((x) => x.estado.nivel !== "ok")
    .sort((a, b) => (a.estado.nivel === "bloqueado" ? -1 : 0) - (b.estado.nivel === "bloqueado" ? -1 : 0));
}
