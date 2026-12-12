import type { Cliente, DocumentoFiscal, Emisor, Talonario } from "@/dominio/tipos";
import { reglasVigentes } from "@/fiscal/reglas";
import { prepararEmision, type BorradorDocumento } from "@/fiscal/emision";
import { PLANTILLAS } from "@/plantillas/giros";
import { sumarDias } from "@/dominio/fechas";
import type { Repositorio } from "./repositorio";
import { CATALOGO_SEMILLA, TIPOS_SEMILLA } from "@/descuentos/semilla/hn-2026-12";

const dl = (codigo: string, nombre: string, tipoDocumento: string, numeroDocumento: string) => ({
  catalogoId: CATALOGO_SEMILLA.id,
  tipo: TIPOS_SEMILLA.find((t) => t.codigo === codigo)!,
  beneficiario: { nombre, tipoDocumento, numeroDocumento },
});

/** Datos de ejemplo: un hotel y un restaurante ficticios. RTN y CAI son inventados. */
export function datosDemo(ahora: string) {
  const hoy = ahora.slice(0, 10);
  const inicioMes = hoy.slice(0, 8) + "01";
  const dia = (n: number) => {
    const d = sumarDias(hoy, -n);
    return (d < inicioMes ? inicioMes : d) + "T" + ahora.slice(11, 19);
  };

  const productos = (giro: "hotel" | "restaurante", pref: string) =>
    PLANTILLAS[giro].productos.map((p, i) => ({ ...p, id: `${pref}-p${i + 1}` }));

  const hotel: Emisor = {
    id: "demo-hotel",
    rtn: "08019018765432",
    razonSocial: "Inversiones Turísticas Valle de Ángeles S. de R.L. (DEMO)",
    nombreComercial: "Hotel Posada del Valle",
    giro: "hotel",
    direccion: "Barrio El Centro, 2 cuadras al sur del parque central, Valle de Ángeles, Francisco Morazán",
    telefono: "+504 2766-0000",
    correo: "reservas@posadadelvalle.demo",
    establecimientos: [
      {
        codigo: "000",
        nombre: "Casa matriz",
        direccion: "Barrio El Centro, Valle de Ángeles, F.M.",
        puntosEmision: [
          { codigo: "001", nombre: "Recepción" },
          { codigo: "002", nombre: "Restaurante del hotel" },
        ],
      },
    ],
    productos: productos("hotel", "hotel"),
    imprenta: { nombre: "", rtn: "", certificado: "" }, // autoimpresor: sin datos de imprenta
    creadoEn: ahora,
  };

  const restaurante: Emisor = {
    id: "demo-resto",
    rtn: "05019023456789",
    razonSocial: "Comidas Típicas del Norte S.A. de C.V. (DEMO)",
    nombreComercial: "Restaurante El Fogón Catracho",
    giro: "restaurante",
    direccion: "Col. Trejo, 3 calle, 15 avenida N.O., San Pedro Sula, Cortés",
    telefono: "+504 2550-0000",
    correo: "hola@elfogon.demo",
    establecimientos: [
      {
        codigo: "000",
        nombre: "Sucursal Trejo",
        direccion: "Col. Trejo, San Pedro Sula, Cortés",
        puntosEmision: [{ codigo: "001", nombre: "Caja 1" }],
      },
      {
        codigo: "001",
        nombre: "Sucursal City Mall",
        direccion: "City Mall, food court, San Pedro Sula",
        puntosEmision: [{ codigo: "001", nombre: "Caja 1" }],
      },
    ],
    productos: productos("restaurante", "resto"),
    imprenta: { nombre: "", rtn: "", certificado: "" }, // autoimpresor: sin datos de imprenta
    creadoEn: ahora,
  };

  const tal = (
    id: string,
    emisorId: string,
    est: string,
    pe: string,
    tipo: string,
    cai: string,
    inicial: number,
    final: number,
    siguiente: number,
    fechaLimite: string,
  ): Talonario => ({
    id,
    emisorId,
    establecimiento: est,
    puntoEmision: pe,
    tipoDocumento: tipo,
    cai,
    rangoInicial: inicial,
    rangoFinal: final,
    siguiente,
    fechaLimite,
    fechaAutorizacion: sumarDias(fechaLimite, -365),
    alertaPorcentaje: 10,
    alertaNumeros: 0,
    alertaDias: 60,
    creadoEn: ahora,
  });

  const talonarios: Talonario[] = [
    // Hotel: factura con poco rango restante para mostrar alerta.
    tal("demo-t-hotel-01", hotel.id, "000", "001", "01", "A1B2C3-D4E5F6-0718A9-B0C1D2-E3F405-6A", 1, 500, 445, sumarDias(hoy, 160)),
    tal("demo-t-hotel-06", hotel.id, "000", "001", "06", "1F2E3D-4C5B6A-798877-665544-332211-0F", 1, 100, 3, sumarDias(hoy, 160)),
    tal("demo-t-hotel-07", hotel.id, "000", "001", "07", "ABCDEF-123456-7890AB-CDEF12-345678-9A", 1, 100, 1, sumarDias(hoy, 160)),
    // Restaurante: factura con fecha límite cercana para mostrar alerta.
    tal("demo-t-resto-01", restaurante.id, "000", "001", "01", "0A0B0C-0D0E0F-101112-131415-161718-19", 1, 5000, 1203, sumarDias(hoy, 20)),
    tal("demo-t-resto-06", restaurante.id, "000", "001", "06", "9F8E7D-6C5B4A-392817-0605F4-E3D2C1-B0", 1, 200, 12, sumarDias(hoy, 200)),
  ];

  const clientes: Cliente[] = [
    { id: "demo-c1", nombre: "Corporación Agroindustrial del Valle S.A.", rtn: "08019011112222", direccion: "Tegucigalpa, M.D.C.", correo: "compras@agrovalle.demo" },
    {
      id: "demo-c2",
      nombre: "Fundación Educativa Esperanza (exonerada)",
      rtn: "08019033334444",
      direccion: "Col. Palmira, Tegucigalpa",
      exoneracion: { constanciaExonerado: "CRE-2026-000123" },
    },
    { id: "demo-c3", nombre: "María Fernanda López", rtn: "05011990123456", direccion: "San Pedro Sula" },
    { id: "demo-c4", nombre: "Distribuidora La Ceiba S. de R.L.", rtn: "01019055556666", direccion: "La Ceiba, Atlántida" },
  ];

  const L = (p: { codigo: string; descripcion: string; precio: number; impuesto: string; cargos?: string[] }, cantidad: number, descuento = 0) => ({
    codigo: p.codigo,
    descripcion: p.descripcion,
    precio: p.precio,
    impuesto: p.impuesto,
    cargos: p.cargos,
    cantidad,
    descuento,
  });
  const hp = hotel.productos;
  const rp = restaurante.productos;

  type Plan = { emisor: Emisor; talonarioId: string; fecha: string; b: Omit<BorradorDocumento, "talonarioId">; refIndice?: number };
  const planes: Plan[] = [
    {
      emisor: hotel,
      talonarioId: "demo-t-hotel-01",
      fecha: dia(9),
      b: {
        consumidorFinal: true,
        cliente: { nombre: "" },
        lineas: [L(hp[0], 2), L(hp[3], 2)],
        camposGiro: { huesped: "Carlos Mejía", habitacion: "104", fechaEntrada: sumarDias(dia(9), -2), fechaSalida: dia(9).slice(0, 10) },
      },
    },
    {
      emisor: hotel,
      talonarioId: "demo-t-hotel-01",
      fecha: dia(7),
      b: {
        consumidorFinal: false,
        cliente: { nombre: clientes[0].nombre, rtn: clientes[0].rtn, direccion: clientes[0].direccion, clienteId: "demo-c1" },
        lineas: [L(hp[1], 3, 300), L(hp[4], 1), L(hp[5], 4)],
        condicionPago: "Crédito",
        camposGiro: { huesped: "Ing. Roberto Paz", habitacion: "210", fechaEntrada: sumarDias(dia(7), -3), fechaSalida: dia(7).slice(0, 10) },
      },
    },
    {
      emisor: hotel,
      talonarioId: "demo-t-hotel-01",
      fecha: dia(5),
      b: {
        consumidorFinal: false,
        cliente: { nombre: clientes[1].nombre, rtn: clientes[1].rtn, direccion: clientes[1].direccion, clienteId: "demo-c2" },
        lineas: [{ ...L(hp[6], 1), impuesto: "EXONERADO", cargos: [] }],
        exoneracion: { ordenCompraExenta: "OCE-0801-2026-004512", constanciaExonerado: "CRE-2026-000123", registroSag: "" },
        camposGiro: {},
        observaciones: "Taller anual de docentes.",
      },
    },
    {
      emisor: hotel,
      talonarioId: "demo-t-hotel-01",
      fecha: dia(3),
      b: {
        consumidorFinal: true,
        cliente: { nombre: "" },
        lineas: [L(hp[2], 1), L(hp[3], 2), { ...L(hp[5], 2), aplicaDescuentoLegal: false }],
        camposGiro: { huesped: "Ana Rivera", habitacion: "301", fechaEntrada: sumarDias(dia(3), -1), fechaSalida: dia(3).slice(0, 10) },
        descuentoLegal: dl("DIS-HOTEL", "Ana Rivera", "Carné SEDESOL", "DIS-0801-2025-00456"),
      },
    },
    {
      emisor: hotel,
      talonarioId: "demo-t-hotel-06",
      fecha: dia(2),
      refIndice: 1,
      b: {
        consumidorFinal: false,
        cliente: { nombre: clientes[0].nombre, rtn: clientes[0].rtn, direccion: clientes[0].direccion, clienteId: "demo-c1" },
        lineas: [L(hp[5], 2)],
        referencia: { numero: "", motivo: "Devolución de consumo de minibar no realizado" },
      },
    },
    {
      emisor: hotel,
      talonarioId: "demo-t-hotel-01",
      fecha: dia(1),
      b: { consumidorFinal: true, cliente: { nombre: "" }, lineas: [L(hp[0], 1)], camposGiro: { huesped: "José Martínez", habitacion: "102" } },
    },
    {
      emisor: restaurante,
      talonarioId: "demo-t-resto-01",
      fecha: dia(8),
      b: { consumidorFinal: true, cliente: { nombre: "" }, lineas: [L(rp[1], 2), L(rp[4], 2), L(rp[5], 2)], camposGiro: { mesa: "4", mesero: "Kevin", comensales: "2" } },
    },
    {
      emisor: restaurante,
      talonarioId: "demo-t-resto-01",
      fecha: dia(6),
      b: {
        consumidorFinal: false,
        cliente: { nombre: clientes[3].nombre, rtn: clientes[3].rtn, direccion: clientes[3].direccion, clienteId: "demo-c4" },
        lineas: [L(rp[2], 6), L(rp[4], 6), L(rp[6], 3)],
        camposGiro: { mesa: "Salón privado", mesero: "Daniela", comensales: "6" },
      },
    },
    {
      emisor: restaurante,
      talonarioId: "demo-t-resto-01",
      fecha: dia(4),
      b: {
        consumidorFinal: true,
        cliente: { nombre: "" },
        lineas: [L(rp[0], 5), L(rp[4], 3)],
        camposGiro: { mesa: "Para llevar" },
        descuentoLegal: dl("TE-RESTAURANTE", "Rosa Amelia Díaz", "DNI", "0801-1958-01234"),
      },
    },
    {
      emisor: restaurante,
      talonarioId: "demo-t-resto-01",
      fecha: dia(2),
      b: {
        consumidorFinal: false,
        cliente: { nombre: clientes[2].nombre, rtn: clientes[2].rtn, direccion: clientes[2].direccion, clienteId: "demo-c3" },
        lineas: [L(rp[3], 2, 30), L(rp[5], 4), L(rp[6], 2)],
        camposGiro: { mesa: "9", mesero: "Kevin", comensales: "3" },
      },
    },
    {
      emisor: restaurante,
      talonarioId: "demo-t-resto-06",
      fecha: dia(1),
      refIndice: 9,
      b: {
        consumidorFinal: false,
        cliente: { nombre: clientes[2].nombre, rtn: clientes[2].rtn, direccion: clientes[2].direccion, clienteId: "demo-c3" },
        lineas: [L(rp[6], 1)],
        referencia: { numero: "", motivo: "Bebida cobrada por error" },
      },
    },
  ];

  const tMap = new Map(talonarios.map((t) => [t.id, { ...t }]));
  const documentos: DocumentoFiscal[] = [];
  planes.forEach((p, i) => {
    const t = tMap.get(p.talonarioId)!;
    const reglas = reglasVigentes(p.fecha);
    let b: BorradorDocumento = { ...p.b, talonarioId: t.id };
    let original: DocumentoFiscal | undefined;
    if (p.refIndice !== undefined) {
      original = documentos[p.refIndice];
      b = {
        ...b,
        referencia: { ...b.referencia!, documentoId: original.id, numero: original.numero, fecha: original.fechaEmision.slice(0, 10), cai: original.cai },
      };
    }
    const r = prepararEmision(b, { emisor: p.emisor, talonario: t, reglas, fechaEmision: p.fecha, id: `demo-d${i + 1}`, original });
    documentos.push(r.documento);
    tMap.set(t.id, r.talonario);
  });

  return { emisores: [hotel, restaurante], talonarios: [...tMap.values()], clientes, documentos };
}

export async function cargarDemo(repo: Repositorio, ahora: string) {
  await repo.vaciar();
  const d = datosDemo(ahora);
  for (const e of d.emisores) await repo.emisores.guardar(e);
  for (const t of d.talonarios) await repo.talonarios.guardar(t);
  for (const c of d.clientes) await repo.clientes.guardar(c);
  for (const doc of d.documentos) await repo.documentos.guardar(doc);
  await repo.catalogosDescuento.guardar(CATALOGO_SEMILLA);
}
