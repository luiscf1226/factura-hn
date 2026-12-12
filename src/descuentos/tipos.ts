/**
 * Descuentos de ley (adulto mayor, discapacidad, otros). Los valores NO
 * están en el código del motor: se cargan como un catálogo versionado,
 * manualmente o desde una fuente externa (JSON, CSV o una API).
 */

export type CategoriaBeneficiario = "tercera-edad" | "cuarta-edad" | "jubilado" | "discapacidad" | "otro";

/** "base": se resta del precio antes de calcular el ISV. "isv": reduce sólo el ISV de la línea. */
export type AplicaA = "base" | "isv";

export type EstadoVerificacion = "verificado" | "verificar" | "ejemplo";

export interface VarianteDia {
  /** Días de la semana (0 = domingo … 6 = sábado). */
  dias: number[];
  porcentajeBp: number;
  etiqueta: string;
}

export interface TipoDescuentoLegal {
  codigo: string;
  nombre: string;
  categoria: CategoriaBeneficiario;
  /** Rubro al que aplica: restaurante, alojamiento, transporte, espectaculos, salud, medicinas, servicios-publicos, servicios-profesionales… */
  rubro: string;
  calculo: { tipo: "porcentaje"; porcentajeBp: number; variantes?: VarianteDia[] } | { tipo: "monto"; montoCentavos: number };
  aplicaA: AplicaA;
  /** Tope del descuento por documento, en centavos. Sin tope si no se indica. */
  topeCentavos?: number;
  /** Documentos de respaldo aceptados (p. ej. DNI, carné de jubilado, carné SEDESOL). */
  documentosRespaldo: string[];
  /** Respaldo adicional, p. ej. "Receta médica original". */
  respaldoAdicional?: string;
  vigenteDesde: string;
  vigenteHasta?: string;
  baseLegal: string;
  fuente: string;
  estado: EstadoVerificacion;
  /** Porción del descuento que el comercio puede deducir de la renta bruta (5000 = 50 %). */
  deducibleRentaBp: number;
  giros?: string[];
  nota?: string;
}

export interface CatalogoDescuentos {
  /** Versión (id) del catálogo, p. ej. "semilla-2026-12" o "manual-20261212-1830". */
  id: string;
  descripcion: string;
  origen: "semilla" | "manual" | "json" | "csv" | "api";
  /** Nombre de archivo, URL o "pantalla de administración". */
  procedencia: string;
  creadoEn: string;
  activo: boolean;
  tipos: TipoDescuentoLegal[];
}

export interface Beneficiario {
  nombre: string;
  tipoDocumento: string;
  numeroDocumento: string;
}

/** Lo que el motor fiscal necesita para calcular (ya resuelto para una fecha). */
export interface DescuentoAplicable {
  codigo: string;
  nombre: string;
  aplicaA: AplicaA;
  porcentajeBp?: number;
  montoCentavos?: number;
  topeCentavos?: number;
}

/** Lo que se guarda en el documento emitido. */
export interface DescuentoLegalDocumento {
  catalogoId: string;
  tipo: TipoDescuentoLegal;
  aplicado: DescuentoAplicable;
  beneficiario: Beneficiario;
  monto: number;
  deducibleRenta: number;
}
