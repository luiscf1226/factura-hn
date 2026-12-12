/** Honduras usa UTC-6 todo el año (sin horario de verano). */
const OFFSET_HN_MS = -6 * 3600 * 1000;

/** "YYYY-MM-DDTHH:mm:ss" en hora de Honduras. */
export function ahoraHN(ahora: Date = new Date()): string {
  return new Date(ahora.getTime() + OFFSET_HN_MS).toISOString().slice(0, 19);
}

export function hoyHN(ahora: Date = new Date()): string {
  return ahoraHN(ahora).slice(0, 10);
}

export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(Date.UTC(+fecha.slice(0, 4), +fecha.slice(5, 7) - 1, +fecha.slice(8, 10)));
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function nombreMes(yyyyMm: string): string {
  return `${MESES[+yyyyMm.slice(5, 7) - 1]} ${yyyyMm.slice(0, 4)}`;
}

/** "12/12/2026" */
export function fechaCorta(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

export function fechaHora(iso: string): string {
  return `${fechaCorta(iso)} ${iso.slice(11, 16)}`;
}
