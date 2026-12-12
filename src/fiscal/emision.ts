import type { DocumentoFiscal, Emisor, LineaBorrador, ReferenciaDocumento, Talonario } from "@/dominio/tipos";
import type { ReglasFiscales, TipoDocumentoRegla } from "./tipos";
import { calcularTotales, ErrorCalculo } from "./calculo";
import { totalEnLetras } from "./letras";
import { esNumeroValido, normalizarRtn, parsearNumero, validarRtn } from "./numeracion";
import { ErrorTalonario, rangoFormateado, siguienteNumero } from "./talonario";
import { dividirRedondeando } from "./dinero";
import type { Beneficiario, DescuentoAplicable, TipoDescuentoLegal } from "@/descuentos/tipos";
import { resolverAplicable, validarBeneficiario } from "@/descuentos/motor";

export interface BorradorDocumento {
  talonarioId: string;
  consumidorFinal: boolean;
  /** `identidad`: tipo y número de documento de identidad (consumidor final sobre el umbral). */
  cliente: { nombre: string; rtn?: string; identidad?: string; direccion?: string; correo?: string; clienteId?: string };
  lineas: LineaBorrador[];
  exoneracion?: Record<string, string>;
  referencia?: ReferenciaDocumento;
  camposGiro?: Record<string, string>;
  condicionPago?: "Contado" | "Crédito";
  observaciones?: string;
  /** Descuento de ley elegido por el cajero, tomado del catálogo activo. */
  descuentoLegal?: { catalogoId: string; tipo: TipoDescuentoLegal; beneficiario: Beneficiario };
}

export class ErrorEmision extends Error {
  constructor(public readonly errores: string[]) {
    super(errores.join(" "));
  }
}

function leerRuta(obj: unknown, ruta: string): unknown {
  return ruta.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
}

export function tipoDocumento(reglas: ReglasFiscales, codigo: string): TipoDocumentoRegla {
  const t = reglas.tiposDocumento.find((d) => d.codigo === codigo);
  if (!t) throw new Error(`Tipo de documento ${codigo} no existe en reglas ${reglas.version}`);
  return t;
}

export function hayExoneradas(lineas: LineaBorrador[], reglas: ReglasFiscales): boolean {
  return lineas.some((l) => reglas.impuestos.find((i) => i.codigo === l.impuesto)?.tipo === "exonerado");
}

/** Valida un borrador contra las reglas. Devuelve la lista de errores (vacía si es válido). */
export function validarBorrador(
  b: BorradorDocumento,
  tipo: TipoDocumentoRegla,
  reglas: ReglasFiscales,
  original?: DocumentoFiscal,
): string[] {
  const errores: string[] = [];
  const cliente = { ...b.cliente, nombre: b.consumidorFinal ? reglas.consumidorFinal.nombre : b.cliente.nombre?.trim() };
  if (b.consumidorFinal) delete cliente.rtn;
  const datos = { cliente, referencia: b.referencia, exoneracion: b.exoneracion };
  for (const c of tipo.camposObligatorios) {
    const v = leerRuta(datos, c.ruta);
    if (v === undefined || v === null || String(v).trim() === "") errores.push(`Falta: ${c.etiqueta}.`);
  }
  if (cliente.rtn && cliente.rtn.trim() !== "") {
    const e = validarRtn(cliente.rtn, reglas);
    if (e) errores.push(`Cliente: ${e}.`);
  }
  if (b.lineas.length === 0) errores.push("Agregue al menos una línea.");
  b.lineas.forEach((l, i) => {
    if (!l.descripcion?.trim()) errores.push(`Línea ${i + 1}: falta la descripción.`);
    if (!(Number(l.cantidad) > 0)) errores.push(`Línea ${i + 1}: la cantidad debe ser mayor que cero.`);
    if (tipo.impuestosPermitidos && !tipo.impuestosPermitidos.includes(l.impuesto))
      errores.push(`Línea ${i + 1}: el tratamiento "${l.impuesto}" no se permite en ${tipo.nombre}.`);
  });
  if (hayExoneradas(b.lineas, reglas)) {
    if (b.consumidorFinal) errores.push("Una venta exonerada no puede ser a consumidor final.");
    if (reglas.exoneracion.requiereRtnCliente && !b.cliente.rtn?.trim())
      errores.push("Las ventas exoneradas requieren el RTN del cliente.");
    for (const c of reglas.exoneracion.campos) {
      if (c.obligatorio && !b.exoneracion?.[c.clave]?.trim()) errores.push(`Falta: ${c.etiqueta}.`);
    }
    const llenos = reglas.exoneracion.campos.filter((c) => b.exoneracion?.[c.clave]?.trim()).length;
    if (llenos < reglas.exoneracion.minimoCampos)
      errores.push(`Venta exonerada: indique ${reglas.exoneracion.campos.map((c) => c.etiqueta).join(", o ")}.`);
  }
  if (tipo.requiereReferencia && b.referencia?.numero) {
    if (!esNumeroValido(b.referencia.numero, reglas)) {
      errores.push(`El número del documento original no tiene el formato ${reglas.numeracion.ejemplo}.`);
    } else if (tipo.referenciaTipos) {
      const p = parsearNumero(b.referencia.numero, reglas);
      if (!tipo.referenciaTipos.includes(p.tipoDocumento))
        errores.push(`Una ${tipo.nombre.toLowerCase()} sólo puede referenciar documentos tipo ${tipo.referenciaTipos.join(", ")}.`);
    }
  }
  if (b.consumidorFinal) {
    try {
      const t = calcularTotales(b.lineas, reglas);
      if (t.total > reglas.consumidorFinal.umbralIdentificacion) {
        const u = (reglas.consumidorFinal.umbralIdentificacion / 100).toLocaleString("en-US", { minimumFractionDigits: 2 });
        if (!b.cliente.nombre?.trim() || !b.cliente.identidad?.trim())
          errores.push(`Ventas a consumidor final mayores de L ${u} requieren nombre y documento de identidad del comprador.`);
      }
    } catch {
      /* se reporta en el cálculo */
    }
  }
  if (original && tipo.clave === "NOTA_CREDITO" && errores.length === 0) {
    try {
      const t = calcularTotales(b.lineas, reglas);
      if (t.total > original.totales.total) errores.push("La nota de crédito no puede ser mayor que el documento original.");
    } catch {
      /* el error de cálculo se reporta abajo */
    }
  }
  return errores;
}

export interface ContextoEmision {
  emisor: Emisor;
  talonario: Talonario;
  reglas: ReglasFiscales;
  /** ISO local, p. ej. "2026-12-12T10:30:00". */
  fechaEmision: string;
  id: string;
  original?: DocumentoFiscal;
}

/**
 * Función pura: valida, numera y calcula. Devuelve el documento listo para
 * guardar y el talonario con el correlativo avanzado.
 */
export function prepararEmision(
  b: BorradorDocumento,
  ctx: ContextoEmision,
): { documento: DocumentoFiscal; talonario: Talonario } {
  const { emisor, talonario, reglas } = ctx;
  if (talonario.emisorId !== emisor.id) throw new ErrorEmision(["El talonario no pertenece a este emisor."]);
  const tipo = tipoDocumento(reglas, talonario.tipoDocumento);
  const errores = validarBorrador(b, tipo, reglas, ctx.original);
  if (!tipo.emitible) errores.unshift(`El prototipo no emite ${tipo.nombre.toLowerCase()}.`);
  let aplicable: DescuentoAplicable | undefined;
  if (b.descuentoLegal) {
    errores.push(...validarBeneficiario(b.descuentoLegal.tipo, b.descuentoLegal.beneficiario));
    try {
      aplicable = resolverAplicable(b.descuentoLegal.tipo, ctx.fechaEmision);
    } catch (e) {
      errores.push((e as Error).message);
    }
  }
  let totales;
  try {
    totales = calcularTotales(b.lineas, reglas, { descuentoLegal: aplicable });
  } catch (e) {
    if (e instanceof ErrorCalculo) errores.push(e.message);
    else throw e;
  }
  let numeracion;
  try {
    numeracion = siguienteNumero(talonario, ctx.fechaEmision, reglas);
  } catch (e) {
    if (e instanceof ErrorTalonario) errores.push(e.message);
    else throw e;
  }
  if (errores.length > 0 || !totales || !numeracion) throw new ErrorEmision(errores);

  const est = emisor.establecimientos.find((e) => e.codigo === talonario.establecimiento);
  const rango = rangoFormateado(talonario, reglas);
  const rtnCliente = b.cliente.rtn?.trim() ? normalizarRtn(b.cliente.rtn) : undefined;
  const documento: DocumentoFiscal = {
    id: ctx.id,
    emisorId: emisor.id,
    talonarioId: talonario.id,
    tipoDocumento: tipo.codigo,
    numero: numeracion.numero,
    correlativo: numeracion.correlativo,
    cai: talonario.cai,
    rangoAutorizadoInicial: rango.inicial,
    rangoAutorizadoFinal: rango.final,
    fechaLimiteEmision: talonario.fechaLimite,
    fechaEmision: ctx.fechaEmision,
    reglasVersion: reglas.version,
    emisor: {
      rtn: emisor.rtn,
      razonSocial: emisor.razonSocial,
      nombreComercial: emisor.nombreComercial,
      giro: emisor.giro,
      direccion: emisor.direccion,
      telefono: emisor.telefono,
      correo: emisor.correo,
      imprenta: { ...emisor.imprenta },
    },
    establecimiento: {
      codigo: talonario.establecimiento,
      nombre: est?.nombre ?? "",
      direccion: est?.direccion ?? emisor.direccion,
    },
    puntoEmision: talonario.puntoEmision,
    cliente: b.consumidorFinal
      ? totales.total > reglas.consumidorFinal.umbralIdentificacion
        ? { nombre: b.cliente.nombre.trim(), identidad: b.cliente.identidad?.trim() }
        : { nombre: reglas.consumidorFinal.nombre }
      : { ...b.cliente, nombre: b.cliente.nombre.trim(), rtn: rtnCliente, identidad: undefined },
    consumidorFinal: b.consumidorFinal,
    lineas: b.lineas.map((l) => ({ ...l })),
    exoneracion: hayExoneradas(b.lineas, reglas) ? { ...b.exoneracion } : undefined,
    referencia: tipo.requiereReferencia ? b.referencia : undefined,
    camposGiro: { ...(b.camposGiro ?? {}) },
    condicionPago: b.condicionPago ?? "Contado",
    observaciones: b.observaciones,
    totales,
    totalEnLetras: totalEnLetras(totales.total, { singular: reglas.moneda.singular, plural: reglas.moneda.plural }),
    estado: "emitido",
    descuentoLegal:
      b.descuentoLegal && aplicable
        ? {
            catalogoId: b.descuentoLegal.catalogoId,
            tipo: b.descuentoLegal.tipo,
            aplicado: aplicable,
            beneficiario: {
              nombre: b.descuentoLegal.beneficiario.nombre.trim(),
              tipoDocumento: b.descuentoLegal.beneficiario.tipoDocumento,
              numeroDocumento: b.descuentoLegal.beneficiario.numeroDocumento.trim(),
            },
            monto: totales.descuentosLegales ?? 0,
            deducibleRenta: dividirRedondeando((totales.descuentosLegales ?? 0) * b.descuentoLegal.tipo.deducibleRentaBp, 10000),
          }
        : undefined,
    electronico: reglas.electronica
      ? { estadoTransmision: reglas.electronica.transmisionImplementada ? "pendiente" : "no-implementada" }
      : undefined,
  };
  return { documento, talonario: { ...talonario, siguiente: talonario.siguiente + 1 } };
}
