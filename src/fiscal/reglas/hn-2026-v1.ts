import type { ReglasFiscales } from "../tipos";

/**
 * Reglas fiscales de Honduras para documentos fiscales pre-impresos o de
 * autoimpresor/sistema computarizado (régimen de facturación del SAR).
 * Fuentes y estado de verificación: docs/requisitos-sar.md
 */
export const HN_2026_V1: ReglasFiscales = {
  version: "hn-2026-v1",
  pais: "HN",
  nombre: "Honduras – Régimen de Facturación (Acuerdo 481-2017 y reformas)",
  vigenteDesde: "2018-01-01",
  baseLegal: [
    "Acuerdo SAR 481-2017: Reglamento del Régimen de Facturación, Otros Documentos Fiscales y Registro Fiscal de Imprentas (La Gaceta 34,413), reformado por 609-2017, 725-2018 y 817-2018 (texto consolidado SAR)",
    "Ley del Impuesto sobre Ventas (Decreto-Ley 24 y reformas)",
    "Decreto 131-98, art. 43: tasa por servicios turísticos 4 % sobre alojamiento",
  ],
  moneda: { codigo: "HNL", simbolo: "L", singular: "LEMPIRA", plural: "LEMPIRAS", decimales: 2 },
  redondeo: { decimales: 2, modo: "mitad-arriba", nivel: "linea" },
  rtn: {
    longitud: 14,
    patron: /^\d{14}$/,
    descripcion: "Registro Tributario Nacional: 14 dígitos numéricos",
  },
  cai: {
    patronMinimo: /^[0-9A-Z]+(-[0-9A-Z]+)*$/,
    patron: /^[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{2}$/,
    ejemplo: "35BD6A-0195F4-B34BAA-8B7D13-37791A-2D",
    descripcion:
      "Código de Autorización de Impresión: serie alfanumérica que genera el SAR. Formato habitual observado 6-6-6-6-6-2 (no fijado por la norma)",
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
      descripcion: "Tasa general del Impuesto sobre Ventas",
    },
    {
      codigo: "ISV18",
      nombre: "Gravado 18 %",
      tasaBp: 1800,
      tipo: "gravado",
      etiquetaBase: "Importe gravado 18 %",
      etiquetaImpuesto: "ISV 18 %",
      descripcion: "Cerveza, aguardiente, licores y otras bebidas alcohólicas; cigarrillos; boletos aéreos en clase ejecutiva, primera o de negocios",
    },
    {
      codigo: "EXENTO",
      nombre: "Exento",
      tasaBp: 0,
      tipo: "exento",
      etiquetaBase: "Importe exento",
      descripcion: "Bienes y servicios exentos por ley (p. ej. canasta básica, medicinas)",
    },
    {
      codigo: "EXONERADO",
      nombre: "Exonerado",
      tasaBp: 0,
      tipo: "exonerado",
      etiquetaBase: "Importe exonerado",
      descripcion: "Venta a un comprador con exoneración vigente (requiere datos de exoneración)",
    },
  ],
  cargosAdicionales: [
    {
      codigo: "TASA_TURISTICA",
      nombre: "Tasa turística 4 %",
      tasaBp: 400,
      giros: ["hotel"],
      descripcion:
        "4 % sobre el alojamiento diario en hoteles (Decreto 131-98, art. 43); el hotel la retiene y la entera al SAR. Se muestra aparte y fuera de la base del ISV (presentación no confirmada).",
    },
  ],
  tiposDocumento: [
    {
      codigo: "01",
      clave: "FACTURA",
      nombre: "Factura",
      titulo: "FACTURA",
      requiereReferencia: false,
      signoVentas: 1,
      camposObligatorios: [{ ruta: "cliente.nombre", etiqueta: "Nombre o razón social del cliente" }],
      leyendas: [],
    },
    {
      codigo: "04",
      clave: "RECIBO",
      nombre: "Recibo por honorarios profesionales",
      titulo: "RECIBO POR HONORARIOS",
      requiereReferencia: false,
      signoVentas: 1,
      camposObligatorios: [{ ruta: "cliente.nombre", etiqueta: "Nombre o razón social del cliente" }],
      leyendas: [],
      nota: "Código 04 confirmado. El Acuerdo 739-2026 dispone que el recibo por honorarios se emita en la Oficina Virtual del SAR; verificar antes de usarlo en producción.",
    },
    {
      codigo: "06",
      clave: "NOTA_CREDITO",
      nombre: "Nota de crédito",
      titulo: "NOTA DE CRÉDITO",
      requiereReferencia: true,
      referenciaTipos: ["01", "04"],
      signoVentas: -1,
      espacioFirmaRecibe: true,
      camposObligatorios: [
        { ruta: "cliente.nombre", etiqueta: "Nombre o razón social del cliente" },
        { ruta: "cliente.rtn", etiqueta: "RTN del adquirente" },
        { ruta: "referencia.numero", etiqueta: "Número del documento que modifica" },
        { ruta: "referencia.cai", etiqueta: "CAI del documento que modifica" },
        { ruta: "referencia.fecha", etiqueta: "Fecha del documento que modifica" },
        { ruta: "referencia.motivo", etiqueta: "Motivo de la emisión" },
      ],
      leyendas: [],
    },
    {
      codigo: "07",
      clave: "NOTA_DEBITO",
      nombre: "Nota de débito",
      titulo: "NOTA DE DÉBITO",
      requiereReferencia: true,
      referenciaTipos: ["01", "04"],
      signoVentas: 1,
      camposObligatorios: [
        { ruta: "cliente.nombre", etiqueta: "Nombre o razón social del cliente" },
        { ruta: "cliente.rtn", etiqueta: "RTN del adquirente" },
        { ruta: "referencia.numero", etiqueta: "Número del documento que modifica" },
        { ruta: "referencia.cai", etiqueta: "CAI del documento que modifica" },
        { ruta: "referencia.fecha", etiqueta: "Fecha del documento que modifica" },
        { ruta: "referencia.motivo", etiqueta: "Motivo de la emisión" },
      ],
      leyendas: [],
    },
  ],
  exoneracion: {
    campos: [
      { clave: "ordenCompraExenta", etiqueta: "N° correlativo de orden de compra exenta", obligatorio: true },
      { clave: "constanciaExonerado", etiqueta: "N° correlativo de constancia de registro de exonerado", obligatorio: true },
      { clave: "registroSag", etiqueta: "N° identificativo del registro de la SAG", obligatorio: false, ayuda: "Sólo para compras agropecuarias exoneradas" },
    ],
    requiereRtnCliente: true,
  },
  consumidorFinal: { nombre: "CONSUMIDOR FINAL", umbralIdentificacion: 1_000_000 },
  leyendasGenerales: [],
  leyendasOpcionales: [
    {
      texto: "LA FACTURA ES BENEFICIO DE TODOS, EXÍJALA",
      imprimirPorDefecto: true,
      nota: "Práctica común; no se encontró en el texto normativo revisado.",
    },
  ],
  leyendaCopias: "ORIGINAL: CLIENTE / COPIA: OBLIGADO TRIBUTARIO EMISOR",
  modalidad: "preimpresa-o-autoimpresor",
  camposImprenta: [
    { ruta: "imprenta.nombre", etiqueta: "Imprenta / sistema" },
    { ruta: "imprenta.rtn", etiqueta: "RTN imprenta" },
    { ruta: "imprenta.certificado", etiqueta: "N° de certificado de autorización" },
  ],
  alertasPorDefecto: { porcentajeRestante: 10, numerosRestantes: 0, diasAntes: 60 },
};
