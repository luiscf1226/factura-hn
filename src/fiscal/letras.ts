/**
 * Total en letras en español, estilo usual en facturas hondureñas:
 *   1200.50 -> "UN MIL DOSCIENTOS LEMPIRAS CON 50/100"
 */

const UNIDADES = [
  "",
  "UNO",
  "DOS",
  "TRES",
  "CUATRO",
  "CINCO",
  "SEIS",
  "SIETE",
  "OCHO",
  "NUEVE",
  "DIEZ",
  "ONCE",
  "DOCE",
  "TRECE",
  "CATORCE",
  "QUINCE",
  "DIECISÉIS",
  "DIECISIETE",
  "DIECIOCHO",
  "DIECINUEVE",
  "VEINTE",
  "VEINTIUNO",
  "VEINTIDÓS",
  "VEINTITRÉS",
  "VEINTICUATRO",
  "VEINTICINCO",
  "VEINTISÉIS",
  "VEINTISIETE",
  "VEINTIOCHO",
  "VEINTINUEVE",
];
const DECENAS = ["", "", "", "TREINTA", "CUARENTA", "CINCUENTA", "SESENTA", "SETENTA", "OCHENTA", "NOVENTA"];
const CENTENAS = [
  "",
  "CIENTO",
  "DOSCIENTOS",
  "TRESCIENTOS",
  "CUATROCIENTOS",
  "QUINIENTOS",
  "SEISCIENTOS",
  "SETECIENTOS",
  "OCHOCIENTOS",
  "NOVECIENTOS",
];

/** 0..999. `apocope` convierte "UNO" final en "UN" (antes de sustantivo o "MIL"). */
function centenas(n: number, apocope: boolean): string {
  if (n === 0) return "";
  if (n === 100) return "CIEN";
  const c = Math.floor(n / 100);
  const resto = n % 100;
  const partes: string[] = [];
  if (c > 0) partes.push(CENTENAS[c]);
  if (resto > 0) {
    let t: string;
    if (resto < 30) t = UNIDADES[resto];
    else {
      const d = Math.floor(resto / 10);
      const u = resto % 10;
      t = DECENAS[d] + (u > 0 ? " Y " + UNIDADES[u] : "");
    }
    if (apocope) {
      if (t.endsWith("VEINTIUNO")) t = t.replace(/VEINTIUNO$/, "VEINTIÚN");
      else if (t.endsWith("UNO")) t = t.replace(/UNO$/, "UN");
    }
    partes.push(t);
  }
  return partes.join(" ");
}

/** Entero no negativo a letras (hasta 999,999,999,999). */
export function enteroALetras(n: number, apocope = true): string {
  if (!Number.isInteger(n) || n < 0) throw new Error("Se esperaba un entero no negativo");
  if (n === 0) return "CERO";
  if (n > 999_999_999_999) throw new Error("Monto demasiado grande");
  const millones = Math.floor(n / 1_000_000);
  const miles = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  const partes: string[] = [];
  if (millones > 0) {
    if (millones === 1) partes.push("UN MILLÓN");
    else partes.push(`${enteroALetrasMiles(millones)} MILLONES`);
  }
  if (miles > 0) {
    // Estilo factura: 1,000 -> "UN MIL"
    partes.push(`${centenas(miles, true)} MIL`);
  }
  if (resto > 0) partes.push(centenas(resto, apocope));
  return partes.join(" ");
}

/** Para el multiplicador de millones (hasta 999,999) con apócope. */
function enteroALetrasMiles(n: number): string {
  const miles = Math.floor(n / 1000);
  const resto = n % 1000;
  const partes: string[] = [];
  if (miles > 0) partes.push(`${centenas(miles, true)} MIL`);
  if (resto > 0) partes.push(centenas(resto, true));
  return partes.join(" ");
}

export interface OpcionesLetras {
  singular?: string;
  plural?: string;
}

/** Centavos enteros a letras: "UN MIL DOSCIENTOS LEMPIRAS CON 50/100". */
export function totalEnLetras(centavos: number, opciones: OpcionesLetras = {}): string {
  const singular = opciones.singular ?? "LEMPIRA";
  const plural = opciones.plural ?? "LEMPIRAS";
  if (!Number.isInteger(centavos) || centavos < 0) throw new Error("Monto inválido para letras");
  const entero = Math.floor(centavos / 100);
  const cent = centavos % 100;
  let texto = enteroALetras(entero, true);
  const exactoMillones = entero >= 1_000_000 && entero % 1_000_000 === 0;
  const moneda = entero === 1 ? singular : plural;
  texto += exactoMillones ? ` DE ${moneda}` : ` ${moneda}`;
  return `${texto} CON ${cent.toString().padStart(2, "0")}/100`;
}
