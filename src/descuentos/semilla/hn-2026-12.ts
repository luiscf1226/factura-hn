import type { CatalogoDescuentos, TipoDescuentoLegal } from "../tipos";

/**
 * Configuración inicial EDITABLE de descuentos de ley, tomada de
 * docs/investigacion-sar-dic2026.md (secciones 11 y 12). El 13-dic-2026 se
 * cotejó cada porcentaje con el texto oficial (Decretos 199-2006, 59-2023,
 * 45-2025 y 160-2005): todos quedan `estado: "verificado"` (TE-SALUD se
 * corrigió de 25 % a 20 %). Ver la tabla en docs/pendientes-para-vender.md.
 *
 * Importante: SEDESOL no aplica ni reembolsa estos descuentos (no se encontró
 * fuente). El comercio los absorbe y los deduce de la renta bruta:
 * 50 % en adulto mayor (Ley 199-2006 art. 33) y 100 % en discapacidad
 * (Decreto 160-2005 art. 54).
 */

const F199 = "https://www.sar.gob.hn/download/decreto-199-2006-no-31361-del-21-de-julio-de-2007-contentivo-de-la-ley-integral-de-proteccion-al-adulto-mayor-y-jubilados/";
const F59 = "https://tsc.gob.hn/web/leyes/Decreto-59-2023.pdf";
const F45 = "https://tsc.gob.hn/web/leyes/Decreto-45-2025.pdf";
const F160 = "https://www.tsc.gob.hn/web/leyes/LEY%20DE%20EQUIDAD%20Y%20DESARROLLO%20INTEGRAL%20PARA%20LAS%20PERSONAS%20CON%20DISCAPACIDAD..pdf";

const DOC_ADULTO = ["DNI", "Carné de jubilado o pensionado", "Carné de residente"];
const DOC_CUARTA = ["DNI"];
const DOC_DISC = ["Carné SEDESOL", "Carné de la alcaldía"];

const pct = (porcentaje: number) => ({ tipo: "porcentaje" as const, porcentajeBp: Math.round(porcentaje * 100) });
const finDeSemana = (lv: number, sd: number) => ({
  tipo: "porcentaje" as const,
  porcentajeBp: lv * 100,
  variantes: [
    { dias: [1, 2, 3, 4, 5], porcentajeBp: lv * 100, etiqueta: "lunes a viernes" },
    { dias: [0, 6], porcentajeBp: sd * 100, etiqueta: "sábado y domingo" },
  ],
});

function t(
  codigo: string,
  nombre: string,
  categoria: TipoDescuentoLegal["categoria"],
  rubro: string,
  calculo: TipoDescuentoLegal["calculo"],
  extra: Partial<TipoDescuentoLegal> & Pick<TipoDescuentoLegal, "baseLegal" | "fuente" | "vigenteDesde">,
): TipoDescuentoLegal {
  const discapacidad = categoria === "discapacidad";
  return {
    codigo,
    nombre,
    categoria,
    rubro,
    calculo,
    aplicaA: "base",
    documentosRespaldo: discapacidad ? DOC_DISC : categoria === "cuarta-edad" ? DOC_CUARTA : DOC_ADULTO,
    estado: "verificado",
    deducibleRentaBp: discapacidad ? 10000 : 5000,
    ...extra,
  };
}

// Los porcentajes de tercera edad vienen del art. 30 original (La Gaceta 31,361, 21-jul-2007); el 59-2023 los mantiene.
const TE = { baseLegal: "Decreto 199-2006, art. 30 (reformado por Decreto 59-2023)", fuente: F199, vigenteDesde: "2007-07-21" };
const CE = { baseLegal: "Decreto 59-2023, art. 30 (cuarta edad, 80 años o más; La Gaceta 36,460)", fuente: F59, vigenteDesde: "2024-02-14" };
const SP = { baseLegal: "Decreto 199-2006, art. 31 (reformado por Decreto 45-2025, sin tope mensual)", fuente: F45, vigenteDesde: "2026-01-19" };
// Fecha de vigencia SIN FUENTE OFICIAL: el art. 84 la fija 20 días después de su publicación en La Gaceta,
// y el PDF del TSC no trae el número ni la fecha de esa Gaceta. Se usa el 30-sep-2005 (sanción) como aproximación.
const DI = { baseLegal: "Decreto 160-2005, art. 53", fuente: F160, vigenteDesde: "2005-09-30" };

export const TIPOS_SEMILLA: TipoDescuentoLegal[] = [
  // Tercera edad (60 a 79 años)
  t("TE-RESTAURANTE", "Tercera edad – restaurante", "tercera-edad", "restaurante", pct(25), { ...TE, baseLegal: "Decreto 199-2006, art. 30 num. 4", giros: ["restaurante"], nota: "Consumo individual en restaurantes y cafeterías de 1.ª y 2.ª categoría (IHT)." }),
  t("TE-ALOJAMIENTO", "Tercera edad – hotel", "tercera-edad", "alojamiento", finDeSemana(30, 20), { ...TE, giros: ["hotel"], nota: "Sobre tarifa regular." }),
  t("TE-PASAJES", "Tercera edad – pasajes", "tercera-edad", "transporte", pct(25), TE),
  t("TE-ESPECTACULOS", "Tercera edad – espectáculos", "tercera-edad", "espectaculos", pct(50), TE),
  t("TE-SALUD", "Tercera edad – hospitales y clínicas", "tercera-edad", "salud", pct(20), { ...TE, baseLegal: "Decreto 199-2006, art. 30 num. 5", nota: "Corregido: 20 % (antes 25 %)." }),
  t("TE-MEDICINAS", "Tercera edad – medicinas con receta", "tercera-edad", "medicinas", pct(25), { ...TE, respaldoAdicional: "Receta médica original firmada y sellada", giros: ["comercio"] }),
  t("TE-PROFESIONALES", "Tercera edad – notariado y servicios profesionales", "tercera-edad", "servicios-profesionales", pct(25), { ...TE, giros: ["servicios"] }),
  t("TE-SERV-PUBLICOS", "Tercera edad – servicios públicos", "tercera-edad", "servicios-publicos", pct(25), { ...SP, nota: "Lo aplica la empresa prestadora (energía, agua, telefonía). Televisión por cable: 30 % (art. 31 num. 4)." }),
  // Cuarta edad (80 años o más)
  t("CE-RESTAURANTE", "Cuarta edad – restaurante", "cuarta-edad", "restaurante", pct(35), { ...CE, giros: ["restaurante"] }),
  t("CE-ALOJAMIENTO", "Cuarta edad – hotel", "cuarta-edad", "alojamiento", finDeSemana(35, 25), { ...CE, giros: ["hotel"] }),
  t("CE-PASAJES", "Cuarta edad – pasajes", "cuarta-edad", "transporte", pct(35), CE),
  t("CE-ESPECTACULOS", "Cuarta edad – espectáculos", "cuarta-edad", "espectaculos", pct(60), CE),
  t("CE-SALUD", "Cuarta edad – hospitales y clínicas", "cuarta-edad", "salud", pct(30), CE),
  t("CE-MEDICINAS", "Cuarta edad – medicinas", "cuarta-edad", "medicinas", pct(40), { ...CE, respaldoAdicional: "Receta médica original", giros: ["comercio"] }),
  t("CE-PROFESIONALES", "Cuarta edad – notariado y servicios profesionales", "cuarta-edad", "servicios-profesionales", pct(30), { ...CE, giros: ["servicios"] }),
  t("CE-SERV-PUBLICOS", "Cuarta edad – servicios públicos", "cuarta-edad", "servicios-publicos", pct(35), { ...SP, nota: "Lo aplica la empresa prestadora. Televisión por cable: 40 % (art. 31 num. 4)." }),
  // Personas con discapacidad
  t("DIS-HOTEL", "Discapacidad – hotel", "discapacidad", "alojamiento", pct(20), { ...DI, giros: ["hotel"] }),
  t("DIS-RESTAURANTE", "Discapacidad – restaurante", "discapacidad", "restaurante", pct(20), { ...DI, giros: ["restaurante"] }),
  t("DIS-ESPECTACULOS", "Discapacidad – espectáculos", "discapacidad", "espectaculos", pct(50), DI),
  t("DIS-MEDICINAS", "Discapacidad – medicinas con receta", "discapacidad", "medicinas", pct(20), { ...DI, respaldoAdicional: "Receta médica", giros: ["comercio"] }),
  t("DIS-TRANSPORTE-URB", "Discapacidad – transporte urbano", "discapacidad", "transporte", pct(25), DI),
  t("DIS-AEREO", "Discapacidad – servicios aéreos y marítimos nacionales", "discapacidad", "transporte", pct(30), DI),
  t("DIS-SALUD", "Discapacidad – hospitales y clínicas", "discapacidad", "salud", pct(20), { ...DI, baseLegal: "Decreto 160-2005, art. 53 num. 8", nota: "Consultas generales 20 %, especialistas 25 %, cirugías 20 %, odontología/laboratorio/rayos X 25 % (nums. 6, 7 y 9)." }),
];

export const CATALOGO_SEMILLA: CatalogoDescuentos = {
  id: "semilla-2026-12-13", // nueva versión: la "semilla-2026-12" anterior tenía valores sin verificar
  descripcion: "Configuración inicial cotejada con La Gaceta el 13-dic-2026 (ver docs/pendientes-para-vender.md)",
  origen: "semilla",
  procedencia: "docs/investigacion-sar-dic2026.md",
  creadoEn: "2026-12-13T00:00:00",
  activo: true,
  tipos: TIPOS_SEMILLA,
};
