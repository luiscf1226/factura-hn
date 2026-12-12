import type { Emisor } from "./tipos";
import type { ReglasFiscales } from "@/fiscal/tipos";
import { validarRtn } from "@/fiscal/numeracion";
import { reglasVigentes } from "@/fiscal/reglas";
import { hoyHN } from "./fechas";

export function validarEmisor(e: Emisor, reglas: ReglasFiscales = reglasVigentes(hoyHN())): string[] {
  const err: string[] = [];
  const r = validarRtn(e.rtn, reglas);
  if (r) err.push(`RTN del negocio: ${r}.`);
  if (!e.razonSocial.trim()) err.push("Falta la razón social.");
  if (!e.nombreComercial.trim()) err.push("Falta el nombre comercial.");
  if (!e.direccion.trim()) err.push("Falta la dirección de la casa matriz.");
  if (e.establecimientos.length === 0) err.push("Agregue al menos un establecimiento.");
  const codigos = new Set<string>();
  e.establecimientos.forEach((est) => {
    if (!/^\d{3}$/.test(est.codigo)) err.push(`Establecimiento "${est.nombre}": el código debe tener 3 dígitos.`);
    if (codigos.has(est.codigo)) err.push(`Código de establecimiento repetido: ${est.codigo}.`);
    codigos.add(est.codigo);
    if (est.puntosEmision.length === 0) err.push(`Establecimiento ${est.codigo}: agregue un punto de emisión.`);
    est.puntosEmision.forEach((p) => {
      if (!/^\d{3}$/.test(p.codigo)) err.push(`Punto de emisión "${p.nombre}" (${est.codigo}): el código debe tener 3 dígitos.`);
    });
  });
  if (e.imprenta.rtn && validarRtn(e.imprenta.rtn, reglas)) err.push("RTN de la imprenta inválido.");
  return err;
}

