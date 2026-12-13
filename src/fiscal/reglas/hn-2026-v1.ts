import type { ReglasFiscales, TipoDocumentoRegla } from "../tipos";

/**
 * Reglas fiscales de Honduras para documentos impresos por imprenta o por
 * autoimpresor/sistema computarizado (Régimen de Facturación del SAR).
 * Fuentes: docs/investigacion-sar-dic2026.md y docs/requisitos-sar.md
 * Cada valor se cotejó con la norma oficial (ver docs/pendientes-para-vender.md,
 * sección 3). Lo que la norma no dice se marca "SIN FUENTE OFICIAL" con el porqué.
 */

const CLIENTE = { ruta: "cliente.nombre", etiqueta: "Nombre o razón social del cliente" };
const REFERENCIA = [
  CLIENTE,
  { ruta: "cliente.rtn", etiqueta: "RTN del adquirente (arts. 26 y 28)" },
  { ruta: "referencia.numero", etiqueta: "Número del documento que modifica" },
  { ruta: "referencia.cai", etiqueta: "CAI del documento que modifica" },
  { ruta: "referencia.fecha", etiqueta: "Fecha del documento que modifica" },
  { ruta: "referencia.motivo", etiqueta: "Motivo de la emisión" },
];

/** Catálogo del Reglamento (texto consolidado). Sólo los `emitible` se ofrecen en la UI. */
export const TIPOS_DOCUMENTO_HN: TipoDocumentoRegla[] = [
  {
    codigo: "01",
    clave: "FACTURA",
    nombre: "Factura",
    titulo: "FACTURA",
    emitible: true,
    requiereReferencia: false,
    signoVentas: 1,
    camposObligatorios: [CLIENTE],
    leyendas: [],
  },
  {
    codigo: "04",
    clave: "RECIBO",
    nombre: "Recibo por honorarios profesionales",
    titulo: "RECIBO POR HONORARIOS PROFESIONALES",
    emitible: true,
    requiereReferencia: false,
    signoVentas: 1,
    camposObligatorios: [CLIENTE],
    leyendas: [],
    nota: "Acuerdo 739-2026, art. 53-A y art. 47: el recibo por honorarios se emite obligatoriamente por la Oficina Virtual del SAR desde que el acuerdo entra en vigor (30 días después del 7-dic-2026). Aquí solo sirve para el demo.",
  },
  {
    codigo: "06",
    clave: "NOTA_CREDITO",
    nombre: "Nota de crédito",
    titulo: "NOTA DE CRÉDITO",
    emitible: true,
    requiereReferencia: true,
    referenciaTipos: ["01", "04"],
    signoVentas: -1,
    espacioFirmaRecibe: true,
    camposObligatorios: REFERENCIA,
    leyendas: [],
  },
  {
    codigo: "07",
    clave: "NOTA_DEBITO",
    nombre: "Nota de débito",
    titulo: "NOTA DE DÉBITO",
    emitible: true,
    requiereReferencia: true,
    referenciaTipos: ["01", "04"],
    signoVentas: 1,
    camposObligatorios: REFERENCIA,
    leyendas: [],
  },
  ...(
    [
      ["05", "COMPROBANTE_RETENCION", "Comprobante de retención"],
      ["08", "GUIA_REMISION", "Guía de remisión"],
      ["10", "FACTURA_PREVALORADA", "Factura prevalorada"],
      ["11", "BOLETA_COMPRA", "Boleta de compra"],
      ["12", "CONSTANCIA_DONACION", "Constancia de donación"],
    ] as const
  ).map(
    ([codigo, clave, nombre]): TipoDocumentoRegla => ({
      codigo,
      clave,
      nombre,
      titulo: nombre.toUpperCase(),
      emitible: false,
      requiereReferencia: false,
      signoVentas: 1,
      camposObligatorios: [],
      leyendas: [],
      nota: "En el catálogo del Reglamento; el prototipo no lo emite.",
    }),
  ),
  {
    codigo: "09",
    clave: "TICKET",
    nombre: "Ticket (máquina registradora)",
    titulo: "TICKET",
    emitible: false,
    requiereReferencia: false,
    signoVentas: 1,
    camposObligatorios: [],
    leyendas: [],
    numeracionPropia: {
      descripcion: "Autogenerada por la máquina registradora: 09 + correlativo de 8 dígitos (mínimo 10 dígitos), sin establecimiento ni punto de emisión",
      patron: /^09\d{8,}$/,
      ejemplo: "0900000001",
    },
    nota: "Código 09 según el Acuerdo 609-2017 (reforma del art. 17 num. 4). El \"03\" del texto consolidado es un resto del texto original. El prototipo no emite tickets.",
  },
];

export const HN_2026_V1: ReglasFiscales = {
  version: "hn-2026-v1",
  activa: true,
  pais: "HN",
  nombre: "Honduras – Régimen de Facturación (Acuerdo 481-2017 y reformas)",
  vigenteDesde: "2018-01-01",
  baseLegal: [
    "Acuerdo SAR 481-2017, Reglamento del Régimen de Facturación, Otros Documentos Fiscales y Registro Fiscal de Imprentas (texto consolidado con 609-2017, 725-2018 y 817-2018)",
    "Ley del Impuesto sobre Ventas, Decreto-Ley 24 (texto consolidado hasta Decreto 59-2022), arts. 3, 6, 9 y 15",
    "Acuerdo 017-2017, Reglamento del Registro de Exonerados",
    "Decreto 131-98, art. 43: tasa por servicios turísticos 4 % sobre alojamiento",
    "Código Tributario, art. 63 num. 3 (y arts. 58 y 144): conservación de documentos 5 años si está inscrito en el RTN, 7 años en los demás casos",
  ],
  moneda: { codigo: "HNL", simbolo: "L", singular: "LEMPIRA", plural: "LEMPIRAS", decimales: 2 },
  // Ley ISV art. 9: menos de 0.005 baja, 0.005 o más sube (confirmado).
  // Nivel "linea": SIN FUENTE OFICIAL. Ni la Ley ISV ni el Reglamento de Facturación dicen si se redondea por línea o por total; es decisión de diseño.
  redondeo: { decimales: 2, modo: "mitad-arriba", nivel: "linea" },
  rtn: {
    longitud: 14,
    patron: /^\d{14}$/,
    descripcion: "Registro Tributario Nacional: 14 dígitos (el Reglamento no fija la longitud; validación práctica)",
  },
  cai: {
    patronMinimo: /^[0-9A-Z]+(-[0-9A-Z]+)*$/,
    patron: /^[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{2}$/,
    ejemplo: "35BD6A-0195F4-B34BAA-8B7D13-37791A-2D",
    descripcion:
      "Clave de Autorización de Impresión: serie alfanumérica que genera el SAR. Formato habitual 6-6-6-6-6-2, como el ejemplo de la guía oficial del SAR (SIN FUENTE OFICIAL que lo fije: el Reglamento art. 4 num. 7 no define la estructura, por eso solo se advierte)",
    vigenciaMaximaMeses: 12, // art. 62: máximo 1 año (fecha a fecha, como la guía SAR "12 Meses")
  },
  numeracion: {
    separador: "-",
    segmentos: [
      { clave: "establecimiento", nombre: "Establecimiento", longitud: 3 },
      { clave: "puntoEmision", nombre: "Punto de emisión", longitud: 3 },
      { clave: "tipoDocumento", nombre: "Tipo de documento", longitud: 2 },
      { clave: "correlativo", nombre: "Correlativo", longitud: 8 },
    ],
    ejemplo: "000-001-01-00000001",
  },
  impuestos: [
    {
      codigo: "ISV15",
      nombre: "Gravado 15 %",
      tasaBp: 1500,
      tipo: "gravado",
      etiquetaBase: "Importe gravado 15 %",
      etiquetaImpuesto: "ISV 15 %",
      descripcion: "Tasa general del ISV (Ley ISV art. 6). Incluye alimentos preparados.",
    },
    {
      codigo: "ISV18",
      nombre: "Gravado 18 %",
      tasaBp: 1800,
      tipo: "gravado",
      etiquetaBase: "Importe gravado 18 %",
      etiquetaImpuesto: "ISV 18 %",
      descripcion:
        "Cerveza, aguardiente, licores y otras bebidas alcohólicas; cigarrillos; boletos aéreos en clase ejecutiva, primera o similar, más allá de la económica (Ley ISV art. 6). Ojo: el cuadro 'Generalidades ISV' del SAR (jun-2026) dice 18 % en boletos sin distinguir clase; prevalece la ley.",
    },
    {
      codigo: "EXENTO",
      nombre: "Exento",
      tasaBp: 0,
      tipo: "exento",
      etiquetaBase: "Importe exento",
      descripcion: "Bienes y servicios exentos por ley (Ley ISV art. 15: canasta básica, medicinas, etc.)",
    },
    {
      codigo: "EXONERADO",
      nombre: "Exonerado",
      tasaBp: 0,
      tipo: "exonerado",
      etiquetaBase: "Importe exonerado",
      descripcion: "Venta a un comprador exonerado (requiere OCE, constancia de exonerado o registro SAG)",
    },
    {
      codigo: "CERO",
      nombre: "Alícuota cero (exportación)",
      tasaBp: 0,
      tipo: "cero",
      etiquetaBase: "Importe alícuota cero",
      descripcion: "Exportaciones (Ley ISV art. 6 último párrafo; Reglamento art. 12)",
    },
  ],
  cargosAdicionales: [
    {
      codigo: "TASA_TURISTICA",
      nombre: "Tasa turística 4 %",
      tasaBp: 400,
      giros: ["hotel"],
      descripcion:
        "4 % sobre el alojamiento diario en hoteles (Decreto 131-98, art. 43; guía SAR formulario 259); el hotel la retiene y la entera al SAR. Exceptuados: pensiones, hospedajes y hoteles de uso popular calificados por el IHT. Mostrarla aparte y fuera de la base del ISV es decisión de diseño: SIN FUENTE OFICIAL sobre su presentación en la factura.",
    },
  ],
  tiposDocumento: TIPOS_DOCUMENTO_HN,
  exoneracion: {
    campos: [
      {
        clave: "ordenCompraExenta",
        etiqueta: "Orden de Compra Exenta (OCE)",
        obligatorio: false,
        ayuda: "La emite SEFIN/DGEFFA; el comprador la crea en PAMEH y la entrega al proveedor (Acuerdo 143-2025)",
      },
      {
        clave: "constanciaExonerado",
        etiqueta: "Constancia del Registro de Exonerados",
        obligatorio: false,
        ayuda: "Renovación anual (Acuerdo 017-2017); personas jurídicas",
      },
      { clave: "registroSag", etiqueta: "Registro de la SAG", obligatorio: false, ayuda: "Sector agroindustrial; personas naturales (Acuerdo 222-2020)" },
    ],
    minimoCampos: 1, // art. 11 num. 4: uno u otro "según corresponda". El número es campo libre (formato de la OCE no publicado).
    requiereRtnCliente: true,
  },
  consumidorFinal: { nombre: "CONSUMIDOR FINAL", umbralIdentificacion: 1_000_000 }, // L 10,000.00, Reglamento art. 11: "excediera" (mayor estricto)
  leyendasGenerales: [],
  leyendasOpcionales: [
    {
      texto: "LA FACTURA ES BENEFICIO DE TODOS, EXÍJALA",
      imprimirPorDefecto: true,
      nota: "SIN FUENTE OFICIAL: no aparece en el Reglamento de Facturación ni en el Acuerdo 739-2026. Es práctica comercial y queda como opcional.",
    },
  ],
  leyendaCopias: "ORIGINAL: CLIENTE / COPIA: OBLIGADO TRIBUTARIO EMISOR",
  modalidad: "preimpresa-o-autoimpresor",
  camposImprenta: [
    { ruta: "imprenta.nombre", etiqueta: "Imprenta" },
    { ruta: "imprenta.rtn", etiqueta: "RTN imprenta" },
    { ruta: "imprenta.certificado", etiqueta: "N° de certificado del Registro Fiscal de Imprentas" },
  ],
  conservacionAnios: 5,
  // art. 59: el nuevo CAI se pide en los 2 meses previos a la fecha límite.
  alertasPorDefecto: { porcentajeRestante: 10, numerosRestantes: 0, diasAntes: 60 },
};
