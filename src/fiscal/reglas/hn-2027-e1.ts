import type { ReglasFiscales } from "../tipos";
import { HN_2026_V1 } from "./hn-2026-v1";

/**
 * Documento Fiscal Electrónico (Acuerdo 739-2026, La Gaceta 37,314 del 7-dic-2026).
 *
 * PREPARADA Y DESACTIVADA (`activa: false`): el Acuerdo crea el marco, pero la
 * obligatoriedad y los protocolos técnicos (JSON, firma, CAEE) dependen de un
 * acuerdo posterior del SAR. No se elige como vigente ni se transmite nada.
 * Para activarla: completar `vigenteDesde` con la fecha oficial, poner
 * `activa: true` e implementar el adaptador de transmisión.
 */
export const HN_2027_E1: ReglasFiscales = {
  ...HN_2026_V1,
  version: "hn-2027-e1",
  activa: false,
  nombre: "Honduras – Documento Fiscal Electrónico (Acuerdo 739-2026) – PREPARADA, NO ACTIVA",
  vigenteDesde: "2027-01-06", // VERIFICAR: vigencia aproximada; la obligatoriedad aún no tiene fecha
  baseLegal: [...HN_2026_V1.baseLegal, "Acuerdo SAR 739-2026: Documentos Fiscales Electrónicos (arts. 35-A, 35-B, 57, 58, 76)"],
  modalidad: "electronica",
  // El 739 elimina la exigencia de destino de ejemplares en documentos electrónicos.
  leyendaCopias: "",
  leyendasGenerales: [
    "Este documento es una representación gráfica del Documento Fiscal Electrónico, emitida únicamente para facilitar la lectura de su contenido pero que no lo sustituye",
  ],
  camposImprenta: [],
  electronica: {
    campos: [
      { clave: "caee", etiqueta: "CAEE (Código de Autorización Electrónica)" },
      { clave: "firma", etiqueta: "Firma electrónica avanzada del emisor" },
      { clave: "urlValidacion", etiqueta: "URL de validación en el portal del SAR" },
      { clave: "estadoTransmision", etiqueta: "Estado de transmisión al SAR (plazo 24 h)" },
    ],
    plazoTransmisionHoras: 24,
    leyendaRepresentacionGrafica:
      "Este documento es una representación gráfica del Documento Fiscal Electrónico, emitida únicamente para facilitar la lectura de su contenido pero que no lo sustituye",
    transmisionImplementada: false,
  },
};
