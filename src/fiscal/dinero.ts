/** Utilidades de dinero en centavos enteros (sin coma flotante en los totales). */

/** División entera con redondeo mitad-arriba (para numeradores no negativos). */
export function dividirRedondeando(numerador: number, denominador: number): number {
  if (denominador <= 0) throw new Error("Denominador inválido");
  const signo = numerador < 0 ? -1 : 1;
  const n = Math.abs(numerador);
  return signo * Math.floor((2 * n + denominador) / (2 * denominador));
}

/** Convierte un monto decimal (número o texto) a centavos, redondeando mitad-arriba. */
export function aCentavos(valor: number | string): number {
  const texto = typeof valor === "number" ? valor.toString() : valor.trim().replace(/,/g, "");
  if (texto === "") return 0;
  if (!/^-?\d+(\.\d+)?(e[-+]?\d+)?$/i.test(texto)) throw new Error(`Monto inválido: ${valor}`);
  if (/e/i.test(texto)) return Math.round(Number(texto) * 100);
  const negativo = texto.startsWith("-");
  const [entero, dec = ""] = texto.replace("-", "").split(".");
  const dosDec = (dec + "000").slice(0, 3);
  let cent = Number(entero) * 100 + Number(dosDec.slice(0, 2));
  if (Number(dosDec[2]) >= 5) cent += 1;
  return negativo ? -cent : cent;
}

/** Convierte una cantidad a milésimas enteras (hasta 3 decimales). */
export function aMilesimas(valor: number | string): number {
  const texto = typeof valor === "number" ? valor.toString() : valor.trim();
  if (texto === "") return 0;
  if (!/^\d+(\.\d+)?$/.test(texto)) throw new Error(`Cantidad inválida: ${valor}`);
  const [entero, dec = ""] = texto.split(".");
  const cuatro = (dec + "0000").slice(0, 4);
  let m = Number(entero) * 1000 + Number(cuatro.slice(0, 3));
  if (Number(cuatro[3]) >= 5) m += 1;
  return m;
}

export function centavosANumero(c: number): number {
  return c / 100;
}

/** "L 1,234.50" */
export function formatoLempiras(centavos: number, simbolo = "L"): string {
  const negativo = centavos < 0;
  const abs = Math.abs(centavos);
  const entero = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const dec = (abs % 100).toString().padStart(2, "0");
  return `${negativo ? "-" : ""}${simbolo} ${entero}.${dec}`;
}
