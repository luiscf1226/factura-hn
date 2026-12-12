import type { TotalesDocumento } from "@/fiscal/calculo";
import type { DescuentoLegalDocumento } from "@/descuentos/tipos";

export type GiroClave = "hotel" | "restaurante" | "comercio" | "servicios";

export interface PuntoEmision {
  codigo: string; // 3 dígitos
  nombre: string;
}

export interface Establecimiento {
  codigo: string; // 3 dígitos
  nombre: string;
  direccion: string;
  puntosEmision: PuntoEmision[];
}

export interface Producto {
  id: string;
  codigo: string;
  descripcion: string;
  /** Precio unitario en lempiras, sin ISV. */
  precio: number;
  impuesto: string; // código de ImpuestoRegla
  cargos?: string[]; // códigos de CargoAdicionalRegla
  unidad?: string;
}

/** Sólo para documentos preimpresos por imprenta; en autoimpresor se deja vacío. */
export interface DatosImprenta {
  nombre: string;
  rtn: string;
  certificado: string;
}

export interface Emisor {
  id: string;
  rtn: string;
  razonSocial: string;
  nombreComercial: string;
  giro: GiroClave;
  direccion: string;
  telefono: string;
  correo: string;
  establecimientos: Establecimiento[];
  productos: Producto[];
  imprenta: DatosImprenta;
  creadoEn: string;
}

export interface Talonario {
  id: string;
  emisorId: string;
  establecimiento: string;
  puntoEmision: string;
  tipoDocumento: string;
  cai: string;
  /** Correlativos (sólo la parte de 8 dígitos). */
  rangoInicial: number;
  rangoFinal: number;
  /** Siguiente correlativo a emitir. */
  siguiente: number;
  /** YYYY-MM-DD inclusive. */
  fechaLimite: string;
  /** Fecha en que el SAR autorizó el CAI (para validar la vigencia máxima de 1 año). */
  fechaAutorizacion?: string;
  alertaPorcentaje: number;
  alertaNumeros: number;
  alertaDias: number;
  creadoEn: string;
}

export interface Cliente {
  id: string;
  nombre: string;
  rtn?: string;
  direccion?: string;
  correo?: string;
  telefono?: string;
  exoneracion?: Record<string, string>;
}

export interface LineaBorrador {
  codigo?: string;
  descripcion: string;
  cantidad: number | string;
  precio: number | string;
  descuento?: number | string;
  impuesto: string;
  cargos?: string[];
  aplicaDescuentoLegal?: boolean;
}

export interface ReferenciaDocumento {
  documentoId?: string;
  numero: string;
  fecha?: string;
  cai?: string;
  motivo: string;
}

export interface DocumentoFiscal {
  id: string;
  emisorId: string;
  talonarioId: string;
  tipoDocumento: string;
  numero: string;
  correlativo: number;
  cai: string;
  rangoAutorizadoInicial: string;
  rangoAutorizadoFinal: string;
  fechaLimiteEmision: string;
  /** ISO, hora local de Honduras. */
  fechaEmision: string;
  reglasVersion: string;
  emisor: Omit<Emisor, "productos" | "establecimientos" | "creadoEn" | "id">;
  establecimiento: { codigo: string; nombre: string; direccion: string };
  puntoEmision: string;
  cliente: { nombre: string; rtn?: string; identidad?: string; direccion?: string; correo?: string; clienteId?: string };
  consumidorFinal: boolean;
  lineas: LineaBorrador[];
  exoneracion?: Record<string, string>;
  referencia?: ReferenciaDocumento;
  camposGiro: Record<string, string>;
  condicionPago: "Contado" | "Crédito";
  observaciones?: string;
  totales: TotalesDocumento;
  /** Descuento de ley aplicado, con la configuración usada y el beneficiario (respaldo para renta). */
  descuentoLegal?: DescuentoLegalDocumento;
  totalEnLetras: string;
  estado: "emitido" | "anulado";
  /** Reservado para Documento Fiscal Electrónico (Acuerdo 739-2026). No se usa en hn-2026-v1. */
  electronico?: {
    caee?: string;
    firma?: string;
    urlValidacion?: string;
    estadoTransmision?: "no-implementada" | "pendiente" | "transmitido" | "rechazado";
    transmitidoEn?: string;
  };
}
