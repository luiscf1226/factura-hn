/**
 * Tipos del motor fiscal. Todo lo que depende de la normativa (tasas, códigos,
 * formatos, leyendas, campos obligatorios) vive en un objeto `ReglasFiscales`
 * versionado. La UI y el cálculo sólo leen de aquí: agregar una versión nueva
 * no requiere tocarlos.
 */

export type TipoImpuesto = "gravado" | "exento" | "exonerado" | "cero";

export interface ImpuestoRegla {
  /** Código interno estable, p. ej. "ISV15". Se guarda en cada línea. */
  codigo: string;
  nombre: string;
  /** Tasa en puntos básicos (1500 = 15 %). Enteros para evitar errores de coma flotante. */
  tasaBp: number;
  tipo: TipoImpuesto;
  /** Etiqueta del subtotal en el documento, p. ej. "Importe gravado 15 %". */
  etiquetaBase: string;
  /** Etiqueta del impuesto en el documento, p. ej. "ISV 15 %". Vacío si no genera impuesto. */
  etiquetaImpuesto?: string;
  descripcion?: string;
}

/** Cargos que no son ISV pero se cobran sobre la base de la línea (p. ej. tasa turística). */
export interface CargoAdicionalRegla {
  codigo: string;
  nombre: string;
  tasaBp: number;
  /** Giros en los que se ofrece por defecto (sólo sugerencia de UI). */
  giros: string[];
  descripcion?: string;
}

export interface SegmentoNumeracion {
  clave: "establecimiento" | "puntoEmision" | "tipoDocumento" | "correlativo";
  nombre: string;
  longitud: number;
}

export interface CampoRegla {
  /** Ruta del dato en el borrador, p. ej. "cliente.nombre" o "referencia.motivo". */
  ruta: string;
  etiqueta: string;
}

export interface CampoExoneracion {
  clave: string;
  etiqueta: string;
  obligatorio: boolean;
  ayuda?: string;
}

export interface TipoDocumentoRegla {
  /** Código de 2 dígitos del segmento "tipo de documento" de la numeración. */
  codigo: string;
  clave: "FACTURA" | "NOTA_CREDITO" | "NOTA_DEBITO" | "RECIBO" | string;
  nombre: string;
  /** Título impreso en el documento. */
  titulo: string;
  /** Si el prototipo permite emitirlo. Los demás quedan en el catálogo como referencia. */
  emitible: boolean;
  /** Si debe referenciar un documento original (notas de crédito/débito). */
  requiereReferencia: boolean;
  /** Tipos de documento que puede referenciar. */
  referenciaTipos?: string[];
  /** +1 suma a ventas, -1 resta (nota de crédito). */
  signoVentas: 1 | -1;
  /** Si admite líneas con impuesto (el recibo puede no llevar ISV). */
  impuestosPermitidos?: string[];
  camposObligatorios: CampoRegla[];
  leyendas: string[];
  /** Numeración propia distinta del formato general (p. ej. el ticket: 09 + correlativo, mínimo 10 dígitos). */
  numeracionPropia?: { descripcion: string; patron: RegExp; ejemplo: string };
  /** Imprime espacio para nombre, identidad y firma de quien recibe (NC, art. 26). */
  espacioFirmaRecibe?: boolean;
  /** Si se marca como dato no confirmado en la investigación. */
  nota?: string;
}

export interface CampoElectronico {
  clave: "caee" | "firma" | "urlValidacion" | "estadoTransmision" | string;
  etiqueta: string;
}

export interface ReglasFiscales {
  version: string;
  /** false = versión preparada pero desactivada: nunca se elige como vigente. */
  activa: boolean;
  pais: "HN";
  nombre: string;
  /** Fecha (YYYY-MM-DD) desde la que aplica. */
  vigenteDesde: string;
  /** Si la fecha de vigencia aún no está definida por la autoridad, por qué. */
  vigenciaPendiente?: string;
  /** Fecha (YYYY-MM-DD) hasta la que aplica (inclusive). Opcional. */
  vigenteHasta?: string;
  baseLegal: string[];
  moneda: {
    codigo: string;
    simbolo: string;
    singular: string;
    plural: string;
    decimales: number;
  };
  redondeo: {
    decimales: number;
    modo: "mitad-arriba";
    /** "linea": el ISV se redondea por línea y luego se suma. */
    nivel: "linea";
  };
  rtn: { longitud: number; patron: RegExp; descripcion: string };
  cai: {
    /** Si no cumple este patrón, el CAI se rechaza. */
    patronMinimo: RegExp;
    /** Patrón habitual; si no cumple se muestra una advertencia (no error). */
    patron: RegExp;
    ejemplo: string;
    descripcion: string;
    /** Vigencia máxima de la autorización en días, contada desde la fecha de autorización. */
    /** Vigencia máxima en meses de calendario (Reglamento art. 62: 1 año). */
    vigenciaMaximaMeses: number;
  };
  numeracion: {
    separador: string;
    segmentos: SegmentoNumeracion[];
    ejemplo: string;
  };
  impuestos: ImpuestoRegla[];
  cargosAdicionales: CargoAdicionalRegla[];
  tiposDocumento: TipoDocumentoRegla[];
  exoneracion: {
    campos: CampoExoneracion[];
    /** Cantidad mínima de campos de exoneración que deben llenarse (p. ej. 1: OCE, constancia o SAG). */
    minimoCampos: number;
    /** Si hay líneas exoneradas, el cliente debe tener RTN. */
    requiereRtnCliente: boolean;
  };
  consumidorFinal: {
    nombre: string;
    /** Por encima de este total (centavos) se exige nombre y documento de identidad del comprador. */
    umbralIdentificacion: number;
  };
  /** Leyendas obligatorias en todo documento. */
  leyendasGenerales: string[];
  /** Leyendas opcionales (eslóganes); se imprimen si `imprimirPorDefecto`. */
  leyendasOpcionales: { texto: string; imprimirPorDefecto: boolean; nota?: string }[];
  leyendaCopias: string;
  /** Modalidad de emisión que describe esta versión. */
  modalidad: "preimpresa-o-autoimpresor" | "electronica";
  /** Datos de la imprenta (sólo documentos preimpresos; se imprimen si el emisor los tiene). */
  camposImprenta: CampoRegla[];
  /** Años que deben conservarse los documentos. */
  conservacionAnios: number;
  /** Sólo en modalidad electrónica: campos reservados (no implementados). */
  electronica?: {
    campos: CampoElectronico[];
    plazoTransmisionHoras: number;
    leyendaRepresentacionGrafica: string;
    transmisionImplementada: false;
  };
  alertasPorDefecto: { porcentajeRestante: number; numerosRestantes: number; diasAntes: number };
}
