import type { ReglasFiscales } from "../tipos";
import { HN_2026_V1 } from "./hn-2026-v1";
import { HN_2027_E1 } from "./hn-2027-e1";

/**
 * Registro de versiones de reglas fiscales. Para agregar una versión:
 * 1. Crear src/fiscal/reglas/<version>.ts exportando un `ReglasFiscales`.
 * 2. Agregarla a REGISTRO con su `vigenteDesde`.
 * Ver docs/reglas-fiscales.md.
 */
export const REGISTRO: ReglasFiscales[] = [HN_2026_V1, HN_2027_E1];

export class RegistroReglas {
  private readonly versiones: ReglasFiscales[];

  constructor(versiones: ReglasFiscales[]) {
    const vistos = new Set<string>();
    for (const v of versiones) {
      if (vistos.has(v.version)) throw new Error(`Versión de reglas duplicada: ${v.version}`);
      vistos.add(v.version);
    }
    this.versiones = [...versiones].sort((a, b) => a.vigenteDesde.localeCompare(b.vigenteDesde));
  }

  todas(): ReglasFiscales[] {
    return [...this.versiones];
  }

  /** Reglas exactas con que se emitió un documento. */
  porVersion(version: string): ReglasFiscales {
    const r = this.versiones.find((v) => v.version === version);
    if (!r) throw new Error(`No existe la versión de reglas fiscales "${version}"`);
    return r;
  }

  /**
   * Versión vigente en una fecha (YYYY-MM-DD): la activa con `vigenteDesde`
   * más reciente que no haya vencido. Las versiones con `activa: false`
   * (preparadas) nunca se eligen.
   */
  vigente(fecha: string): ReglasFiscales {
    const dia = fecha.slice(0, 10);
    const candidatas = this.versiones.filter(
      (v) => v.activa && v.vigenteDesde <= dia && (!v.vigenteHasta || dia <= v.vigenteHasta),
    );
    const r = candidatas[candidatas.length - 1];
    if (!r) throw new Error(`No hay reglas fiscales vigentes para ${dia}`);
    return r;
  }
}

export const registroReglas = new RegistroReglas(REGISTRO);

export function reglasVigentes(fecha: string): ReglasFiscales {
  return registroReglas.vigente(fecha);
}

export function reglasPorVersion(version: string): ReglasFiscales {
  return registroReglas.porVersion(version);
}
