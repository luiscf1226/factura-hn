import type { Talonario } from "@/dominio/tipos";
import type { ReglasFiscales } from "./tipos";
import { formatearNumero, maxCorrelativo, validarCai } from "./numeracion";

export class ErrorTalonario extends Error {
  constructor(
    message: string,
    public readonly codigo: "FUERA_DE_RANGO" | "VENCIDO" | "INVALIDO",
  ) {
    super(message);
  }
}

export function diasEntre(desde: string, hasta: string): number {
  const a = Date.UTC(+desde.slice(0, 4), +desde.slice(5, 7) - 1, +desde.slice(8, 10));
  const b = Date.UTC(+hasta.slice(0, 4), +hasta.slice(5, 7) - 1, +hasta.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

/** Suma meses de calendario a una fecha AAAA-MM-DD (si el día no existe, usa el último del mes). */
export function sumarMeses(fecha: string, meses: number): string {
  const a = +fecha.slice(0, 4), m = +fecha.slice(5, 7) - 1 + meses, d = +fecha.slice(8, 10);
  const anio = a + Math.floor(m / 12), mes = ((m % 12) + 12) % 12;
  const ultimo = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  return `${anio}-${String(mes + 1).padStart(2, "0")}-${String(Math.min(d, ultimo)).padStart(2, "0")}`;
}

export function validarTalonario(t: Omit<Talonario, "id" | "creadoEn">, reglas: ReglasFiscales): string[] {
  const errores: string[] = [];
  const e = validarCai(t.cai, reglas);
  if (e) errores.push(e);
  if (!/^\d{3}$/.test(t.establecimiento)) errores.push("El establecimiento debe tener 3 dígitos");
  if (!/^\d{3}$/.test(t.puntoEmision)) errores.push("El punto de emisión debe tener 3 dígitos");
  if (!reglas.tiposDocumento.some((d) => d.codigo === t.tipoDocumento)) errores.push("Tipo de documento inválido");
  const max = maxCorrelativo(reglas);
  if (!Number.isInteger(t.rangoInicial) || t.rangoInicial < 1 || t.rangoInicial > max)
    errores.push("Rango inicial inválido");
  if (!Number.isInteger(t.rangoFinal) || t.rangoFinal < 1 || t.rangoFinal > max) errores.push("Rango final inválido");
  if (t.rangoFinal < t.rangoInicial) errores.push("El rango final debe ser mayor o igual al inicial");
  if (t.siguiente < t.rangoInicial || t.siguiente > t.rangoFinal + 1)
    errores.push("El siguiente correlativo debe estar dentro del rango");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.fechaLimite)) errores.push("Fecha límite de emisión inválida");
  else if (t.fechaAutorizacion) {
    const meses = reglas.cai.vigenciaMaximaMeses;
    if (diasEntre(t.fechaAutorizacion, t.fechaLimite) < 0) errores.push("La fecha límite no puede ser anterior a la autorización");
    else if (t.fechaLimite > sumarMeses(t.fechaAutorizacion, meses))
      errores.push(`La autorización dura como máximo ${meses === 12 ? "1 año" : `${meses} meses`} de calendario: revise la fecha límite`);
  }
  return errores;
}

export function rangoFormateado(t: Talonario, reglas: ReglasFiscales): { inicial: string; final: string } {
  const base = { establecimiento: t.establecimiento, puntoEmision: t.puntoEmision, tipoDocumento: t.tipoDocumento };
  return {
    inicial: formatearNumero({ ...base, correlativo: t.rangoInicial }, reglas),
    final: formatearNumero({ ...base, correlativo: t.rangoFinal }, reglas),
  };
}

/**
 * Devuelve el siguiente número a emitir o lanza ErrorTalonario si el
 * talonario está agotado o la fecha de emisión pasó la fecha límite.
 */
export function siguienteNumero(
  t: Talonario,
  fechaEmision: string,
  reglas: ReglasFiscales,
): { numero: string; correlativo: number } {
  const dia = fechaEmision.slice(0, 10);
  if (dia > t.fechaLimite) {
    throw new ErrorTalonario(
      `El talonario venció: la fecha límite de emisión fue ${t.fechaLimite}. Solicite un nuevo CAI.`,
      "VENCIDO",
    );
  }
  if (t.siguiente > t.rangoFinal || t.siguiente < t.rangoInicial) {
    throw new ErrorTalonario(
      "El rango autorizado está agotado. Solicite un nuevo rango/CAI antes de seguir emitiendo.",
      "FUERA_DE_RANGO",
    );
  }
  const numero = formatearNumero(
    {
      establecimiento: t.establecimiento,
      puntoEmision: t.puntoEmision,
      tipoDocumento: t.tipoDocumento,
      correlativo: t.siguiente,
    },
    reglas,
  );
  return { numero, correlativo: t.siguiente };
}

export type NivelAlerta = "ok" | "aviso" | "bloqueado";

export interface EstadoTalonario {
  nivel: NivelAlerta;
  restantes: number;
  total: number;
  usados: number;
  porcentajeRestante: number;
  diasRestantes: number;
  mensajes: string[];
}

export function estadoTalonario(t: Talonario, hoy: string): EstadoTalonario {
  const total = t.rangoFinal - t.rangoInicial + 1;
  const restantes = Math.max(0, t.rangoFinal - t.siguiente + 1);
  const usados = total - restantes;
  const porcentajeRestante = total > 0 ? (restantes / total) * 100 : 0;
  const diasRestantes = diasEntre(hoy.slice(0, 10), t.fechaLimite);
  const mensajes: string[] = [];
  let nivel: NivelAlerta = "ok";
  if (restantes === 0) {
    nivel = "bloqueado";
    mensajes.push("Rango agotado: no se puede emitir.");
  }
  if (diasRestantes < 0) {
    nivel = "bloqueado";
    mensajes.push(`Vencido desde ${t.fechaLimite}: no se puede emitir.`);
  }
  if (nivel !== "bloqueado") {
    const pocoPorcentaje = t.alertaPorcentaje > 0 && porcentajeRestante <= t.alertaPorcentaje;
    const pocosNumeros = t.alertaNumeros > 0 && restantes <= t.alertaNumeros;
    if (pocoPorcentaje || pocosNumeros) {
      nivel = "aviso";
      mensajes.push(`Quedan ${restantes} de ${total} números (${porcentajeRestante.toFixed(1)} %).`);
    }
    if (t.alertaDias > 0 && diasRestantes <= t.alertaDias) {
      nivel = "aviso";
      mensajes.push(
        diasRestantes === 0
          ? "Hoy es el último día para emitir con este CAI."
          : `Faltan ${diasRestantes} días para la fecha límite (${t.fechaLimite}).`,
      );
    }
  }
  return { nivel, restantes, total, usados, porcentajeRestante, diasRestantes, mensajes };
}
