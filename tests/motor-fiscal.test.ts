import { describe, expect, it } from "vitest";
import { calcularLinea, calcularTotales } from "@/fiscal/calculo";
import { aCentavos, dividirRedondeando, formatoLempiras } from "@/fiscal/dinero";
import { totalEnLetras } from "@/fiscal/letras";
import { advertenciaCai, esNumeroValido, formatearNumero, parsearNumero, validarCai, validarRtn } from "@/fiscal/numeracion";
import { HN_2026_V1 } from "@/fiscal/reglas/hn-2026-v1";
import { RegistroReglas, registroReglas, reglasVigentes } from "@/fiscal/reglas";
import { ErrorTalonario, estadoTalonario, siguienteNumero, sumarMeses, validarTalonario } from "@/fiscal/talonario";
import { ErrorEmision, prepararEmision, type BorradorDocumento } from "@/fiscal/emision";
import type { ReglasFiscales } from "@/fiscal/tipos";
import type { Emisor, Talonario } from "@/dominio/tipos";

const R = HN_2026_V1;

describe("cálculo de ISV", () => {
  it("ISV 15 % sobre la base", () => {
    const l = calcularLinea({ descripcion: "Plato", cantidad: 2, precio: 150, impuesto: "ISV15" }, R);
    expect(l.base).toBe(30000);
    expect(l.impuesto).toBe(4500);
    expect(l.total).toBe(34500);
  });

  it("ISV 18 % sobre bebidas alcohólicas", () => {
    const l = calcularLinea({ descripcion: "Cerveza", cantidad: 3, precio: 45, impuesto: "ISV18" }, R);
    expect(l.base).toBe(13500);
    expect(l.impuesto).toBe(2430);
  });

  it("exento y exonerado no generan impuesto y se separan en el desglose", () => {
    const t = calcularTotales(
      [
        { descripcion: "Arroz", cantidad: 1, precio: 100, impuesto: "EXENTO" },
        { descripcion: "Equipo", cantidad: 1, precio: 1000, impuesto: "EXONERADO" },
        { descripcion: "Servicio", cantidad: 1, precio: 200, impuesto: "ISV15" },
        { descripcion: "Vino", cantidad: 1, precio: 300, impuesto: "ISV18" },
      ],
      R,
    );
    expect(t.bases).toEqual({ ISV15: 20000, ISV18: 30000, EXENTO: 10000, EXONERADO: 100000, CERO: 0 });
    expect(t.impuestos).toEqual({ ISV15: 3000, ISV18: 5400 });
    expect(t.totalImpuestos).toBe(8400);
    expect(t.total).toBe(160000 + 8400);
  });

  it("descuento se resta antes del impuesto", () => {
    const t = calcularTotales(
      [{ descripcion: "Habitación", cantidad: 2, precio: 1000, descuento: 200, impuesto: "ISV15" }],
      R,
    );
    expect(t.subtotal).toBe(200000);
    expect(t.descuentos).toBe(20000);
    expect(t.bases.ISV15).toBe(180000);
    expect(t.impuestos.ISV15).toBe(27000);
    expect(t.total).toBe(207000);
  });

  it("tasa turística 4 % se calcula aparte del ISV", () => {
    const t = calcularTotales(
      [{ descripcion: "Noche", cantidad: 1, precio: 1000, impuesto: "ISV15", cargos: ["TASA_TURISTICA"] }],
      R,
    );
    expect(t.impuestos.ISV15).toBe(15000);
    expect(t.cargos.TASA_TURISTICA).toBe(4000);
    expect(t.total).toBe(119000);
  });

  it("rechaza descuentos mayores al importe e impuestos desconocidos", () => {
    expect(() => calcularLinea({ descripcion: "x", cantidad: 1, precio: 10, descuento: 11, impuesto: "ISV15" }, R)).toThrow();
    expect(() => calcularLinea({ descripcion: "x", cantidad: 1, precio: 10, impuesto: "ISV99" }, R)).toThrow();
  });
});

describe("redondeo", () => {
  it("mitad arriba en centavos", () => {
    expect(dividirRedondeando(5, 10)).toBe(1);
    expect(dividirRedondeando(4, 10)).toBe(0);
    expect(aCentavos("1.005")).toBe(101);
    expect(aCentavos("1.004")).toBe(100);
    expect(aCentavos(0.1 + 0.2)).toBe(30);
  });

  it("ISV redondeado por línea: 0.03 × 15 % = 0.0045 -> 0.00; 0.10 × 15 % = 0.015 -> 0.02", () => {
    expect(calcularLinea({ descripcion: "a", cantidad: 1, precio: 0.03, impuesto: "ISV15" }, R).impuesto).toBe(0);
    expect(calcularLinea({ descripcion: "a", cantidad: 1, precio: 0.1, impuesto: "ISV15" }, R).impuesto).toBe(2);
  });

  it("cantidades decimales", () => {
    const l = calcularLinea({ descripcion: "Queso", cantidad: "1.5", precio: "33.33", impuesto: "EXENTO" }, R);
    expect(l.bruto).toBe(5000); // 49.995 -> 50.00
  });

  it("formato de lempiras", () => {
    expect(formatoLempiras(123456789)).toBe("L 1,234,567.89");
    expect(formatoLempiras(5)).toBe("L 0.05");
  });
});

describe("total en letras", () => {
  const casos: [number, string][] = [
    [1, "CERO LEMPIRAS CON 01/100"],
    [0, "CERO LEMPIRAS CON 00/100"],
    [100, "UN LEMPIRA CON 00/100"],
    [2150, "VEINTIÚN LEMPIRAS CON 50/100"],
    [10000, "CIEN LEMPIRAS CON 00/100"],
    [10100, "CIENTO UN LEMPIRAS CON 00/100"],
    [100000, "UN MIL LEMPIRAS CON 00/100"],
    [120050, "UN MIL DOSCIENTOS LEMPIRAS CON 50/100"],
    [1599999, "QUINCE MIL NOVECIENTOS NOVENTA Y NUEVE LEMPIRAS CON 99/100"],
    [2100000, "VEINTIÚN MIL LEMPIRAS CON 00/100"],
    [10000000, "CIEN MIL LEMPIRAS CON 00/100"],
    [100000000, "UN MILLÓN DE LEMPIRAS CON 00/100"],
    [100000075, "UN MILLÓN DE LEMPIRAS CON 75/100"],
    [100100000, "UN MILLÓN UN MIL LEMPIRAS CON 00/100"],
    [250000000, "DOS MILLONES QUINIENTOS MIL LEMPIRAS CON 00/100"],
    [300000000, "TRES MILLONES DE LEMPIRAS CON 00/100"],
    [2134567899, "VEINTIÚN MILLONES TRESCIENTOS CUARENTA Y CINCO MIL SEISCIENTOS SETENTA Y OCHO LEMPIRAS CON 99/100"],
    [4500, "CUARENTA Y CINCO LEMPIRAS CON 00/100"],
    [3100, "TREINTA Y UN LEMPIRAS CON 00/100"],
  ];
  it.each(casos)("%i centavos -> %s", (c, esperado) => {
    expect(totalEnLetras(c)).toBe(esperado);
  });
});

describe("numeración, RTN y CAI", () => {
  it("formatea 000-001-01-00000001", () => {
    expect(
      formatearNumero({ establecimiento: "000", puntoEmision: "001", tipoDocumento: "01", correlativo: 1 }, R),
    ).toBe("000-001-01-00000001");
  });
  it("valida y parsea", () => {
    expect(esNumeroValido("000-001-01-00000123", R)).toBe(true);
    expect(esNumeroValido("000-001-01-0000123", R)).toBe(false);
    expect(esNumeroValido("000-001-01-00000000", R)).toBe(false);
    expect(esNumeroValido("0000010100000001", R)).toBe(false);
    expect(parsearNumero("002-003-06-00000045", R)).toEqual({
      establecimiento: "002",
      puntoEmision: "003",
      tipoDocumento: "06",
      correlativo: 45,
    });
  });
  it("rechaza segmentos con largo incorrecto o correlativo fuera de límites", () => {
    expect(() => formatearNumero({ establecimiento: "1", puntoEmision: "001", tipoDocumento: "01", correlativo: 1 }, R)).toThrow();
    expect(() => formatearNumero({ establecimiento: "000", puntoEmision: "001", tipoDocumento: "01", correlativo: 100000000 }, R)).toThrow();
  });
  it("RTN de 14 dígitos", () => {
    expect(validarRtn("08019012345678", R)).toBeNull();
    expect(validarRtn("0801-9012-345678", R)).toBeNull();
    expect(validarRtn("0801901234567", R)).not.toBeNull();
    expect(validarRtn("0801901234567A", R)).not.toBeNull();
  });
  it("CAI: error si es inválido, advertencia si no tiene el formato habitual", () => {
    expect(validarCai("35BD6A-0195F4-B34BAA-8B7D13-37791A-2D", R)).toBeNull();
    expect(validarCai("35bd6a-0195f4-b34baa-8b7d13-37791a-2d", R)).toBeNull();
    expect(advertenciaCai("35BD6A-0195F4-B34BAA-8B7D13-37791A-2D", R)).toBeNull();
    expect(validarCai("35BD6A-0195F4-B34BAA", R)).toBeNull();
    expect(advertenciaCai("35BD6A-0195F4-B34BAA", R)).not.toBeNull();
    expect(validarCai("", R)).not.toBeNull();
    expect(validarCai("CAI con espacios!", R)).not.toBeNull();
  });
});

const talonarioBase: Talonario = {
  id: "t1",
  emisorId: "e1",
  establecimiento: "000",
  puntoEmision: "001",
  tipoDocumento: "01",
  cai: "35BD6A-0195F4-B34BAA-8B7D13-37791A-2D",
  rangoInicial: 1,
  rangoFinal: 100,
  siguiente: 1,
  fechaLimite: "2026-12-31",
  alertaPorcentaje: 10,
  alertaNumeros: 0,
  alertaDias: 30,
  creadoEn: "2026-01-01",
};

describe("talonarios: bloqueo y alertas", () => {
  it("entrega el siguiente número", () => {
    expect(siguienteNumero({ ...talonarioBase, siguiente: 7 }, "2026-06-01", R).numero).toBe("000-001-01-00000007");
  });
  it("permite emitir el mismo día de la fecha límite", () => {
    expect(() => siguienteNumero(talonarioBase, "2026-12-31T23:59:00", R)).not.toThrow();
  });
  it("bloquea después de la fecha límite", () => {
    try {
      siguienteNumero(talonarioBase, "2027-01-01T00:00:00", R);
      throw new Error("no bloqueó");
    } catch (e) {
      expect(e).toBeInstanceOf(ErrorTalonario);
      expect((e as ErrorTalonario).codigo).toBe("VENCIDO");
    }
  });
  it("bloquea fuera de rango", () => {
    expect(() => siguienteNumero({ ...talonarioBase, siguiente: 101 }, "2026-06-01", R)).toThrow(/agotado/);
  });
  it("alerta por porcentaje restante", () => {
    const e = estadoTalonario({ ...talonarioBase, siguiente: 92 }, "2026-01-15");
    expect(e.restantes).toBe(9);
    expect(e.nivel).toBe("aviso");
  });
  it("alerta por N números restantes", () => {
    const e = estadoTalonario({ ...talonarioBase, rangoFinal: 1000, alertaPorcentaje: 0, alertaNumeros: 20, siguiente: 985 }, "2026-01-15");
    expect(e.nivel).toBe("aviso");
    expect(e.restantes).toBe(16);
  });
  it("alerta por fecha cercana y sin alerta cuando está holgado", () => {
    expect(estadoTalonario(talonarioBase, "2026-12-10").nivel).toBe("aviso");
    expect(estadoTalonario(talonarioBase, "2026-12-10").diasRestantes).toBe(21);
    expect(estadoTalonario(talonarioBase, "2026-06-10").nivel).toBe("ok");
  });
  it("estado bloqueado si venció o se agotó", () => {
    expect(estadoTalonario(talonarioBase, "2027-02-01").nivel).toBe("bloqueado");
    expect(estadoTalonario({ ...talonarioBase, siguiente: 101 }, "2026-06-01").nivel).toBe("bloqueado");
  });
});

const emisor: Emisor = {
  id: "e1",
  rtn: "08019012345678",
  razonSocial: "Hotel Prueba S. de R.L.",
  nombreComercial: "Hotel Prueba",
  giro: "hotel",
  direccion: "Tegucigalpa",
  telefono: "2222-2222",
  correo: "a@b.hn",
  establecimientos: [{ codigo: "000", nombre: "Casa matriz", direccion: "Tegucigalpa", puntosEmision: [{ codigo: "001", nombre: "Caja" }] }],
  productos: [],
  imprenta: { nombre: "Imprenta X", rtn: "08019000000000", certificado: "123" },
  creadoEn: "2026-01-01",
};

const borrador: BorradorDocumento = {
  talonarioId: "t1",
  consumidorFinal: true,
  cliente: { nombre: "" },
  lineas: [{ descripcion: "Noche", cantidad: 1, precio: 1000, impuesto: "ISV15" }],
};

describe("emisión", () => {
  it("emite factura a consumidor final y avanza el correlativo", () => {
    const r = prepararEmision(borrador, { emisor, talonario: talonarioBase, reglas: R, fechaEmision: "2026-06-01T10:00:00", id: "d1" });
    expect(r.documento.numero).toBe("000-001-01-00000001");
    expect(r.documento.cliente.nombre).toBe("CONSUMIDOR FINAL");
    expect(r.documento.reglasVersion).toBe("hn-2026-v1");
    expect(r.documento.totalEnLetras).toBe("UN MIL CIENTO CINCUENTA LEMPIRAS CON 00/100");
    expect(r.talonario.siguiente).toBe(2);
  });
  it("exoneración exige RTN y datos de exoneración", () => {
    const b: BorradorDocumento = {
      ...borrador,
      consumidorFinal: false,
      cliente: { nombre: "ONG" },
      lineas: [{ descripcion: "Salón", cantidad: 1, precio: 5000, impuesto: "EXONERADO" }],
    };
    const ctx = { emisor, talonario: talonarioBase, reglas: R, fechaEmision: "2026-06-01T10:00:00", id: "d2" };
    expect(() => prepararEmision(b, ctx)).toThrow(ErrorEmision);
    const ok = prepararEmision(
      { ...b, cliente: { nombre: "ONG", rtn: "08019099999999" }, exoneracion: { ordenCompraExenta: "OCE-1", constanciaExonerado: "CRE-1" } },
      ctx,
    );
    expect(ok.documento.totales.bases.EXONERADO).toBe(500000);
    expect(ok.documento.exoneracion?.ordenCompraExenta).toBe("OCE-1");
  });
  it("nota de crédito exige referencia y motivo", () => {
    const tNC = { ...talonarioBase, tipoDocumento: "06" };
    const ctx = { emisor, talonario: tNC, reglas: R, fechaEmision: "2026-06-01T10:00:00", id: "d3" };
    expect(() => prepararEmision(borrador, ctx)).toThrow(/documento que modifica/);
    expect(() =>
      prepararEmision({ ...borrador, referencia: { numero: "000-001-01-00000001", motivo: "Devolución" } }, ctx),
    ).toThrow(/RTN del adquirente/);
    const r = prepararEmision(
      {
        ...borrador,
        consumidorFinal: false,
        cliente: { nombre: "Empresa X", rtn: "08019011112222" },
        referencia: { numero: "000-001-01-00000001", cai: talonarioBase.cai, fecha: "2026-05-30", motivo: "Devolución" },
      },
      ctx,
    );
    expect(r.documento.numero).toBe("000-001-06-00000001");
  });
  it("nota de crédito no puede referenciar otra nota", () => {
    const ctx = { emisor, talonario: { ...talonarioBase, tipoDocumento: "06" }, reglas: R, fechaEmision: "2026-06-01T10:00:00", id: "d4" };
    const b = {
      ...borrador,
      consumidorFinal: false,
      cliente: { nombre: "Empresa X", rtn: "08019011112222" },
      referencia: { numero: "000-001-06-00000001", cai: talonarioBase.cai, fecha: "2026-05-30", motivo: "x" },
    };
    expect(() => prepararEmision(b, ctx)).toThrow(/sólo puede referenciar/);
  });
  it("consumidor final sobre L 10,000 exige nombre e identidad", () => {
    const ctx = { emisor, talonario: talonarioBase, reglas: R, fechaEmision: "2026-06-01T10:00:00", id: "d5" };
    const grande = { ...borrador, lineas: [{ descripcion: "Suite", cantidad: 5, precio: 3200, impuesto: "ISV15" }] };
    expect(() => prepararEmision(grande, ctx)).toThrow(/documento de identidad/);
    const ok = prepararEmision({ ...grande, cliente: { nombre: "Juan Pérez", identidad: "DNI 0801-1990-12345" } }, ctx);
    expect(ok.documento.cliente).toEqual({ nombre: "Juan Pérez", identidad: "DNI 0801-1990-12345" });
  });
  it("no emite con talonario vencido", () => {
    expect(() =>
      prepararEmision(borrador, { emisor, talonario: talonarioBase, reglas: R, fechaEmision: "2027-01-02T10:00:00", id: "x" }),
    ).toThrow(/venció/);
  });
});

describe("versiones de reglas", () => {
  const V2: ReglasFiscales = {
    ...HN_2026_V1,
    version: "hn-2027-x",
    activa: true,
    nombre: "Ejemplo: versión con otra tasa",
    vigenteDesde: "2027-07-01",
    modalidad: "electronica",
    impuestos: HN_2026_V1.impuestos.map((i) => (i.codigo === "ISV15" ? { ...i, tasaBp: 1600, etiquetaImpuesto: "ISV 16 %" } : i)),
  };
  const reg = new RegistroReglas([HN_2026_V1, V2]);

  it("elige la versión vigente por fecha", () => {
    expect(reg.vigente("2026-12-12").version).toBe("hn-2026-v1");
    expect(reg.vigente("2027-07-01").version).toBe("hn-2027-x");
    expect(reglasVigentes("2026-12-12").version).toBe("hn-2026-v1");
  });
  it("el mismo cálculo usa la tasa de la versión que se le pase", () => {
    const linea = [{ descripcion: "x", cantidad: 1, precio: 100, impuesto: "ISV15" }];
    expect(calcularTotales(linea, reg.porVersion("hn-2026-v1")).impuestos.ISV15).toBe(1500);
    expect(calcularTotales(linea, reg.porVersion("hn-2027-x")).impuestos.ISV15).toBe(1600);
  });
  it("el documento guarda la versión con que se emitió", () => {
    const r = prepararEmision(borrador, {
      emisor,
      talonario: { ...talonarioBase, fechaLimite: "2027-12-31" },
      reglas: reg.vigente("2027-08-01"),
      fechaEmision: "2027-08-01T10:00:00",
      id: "d9",
    });
    expect(r.documento.reglasVersion).toBe("hn-2027-x");
    expect(r.documento.totales.impuestos.ISV15).toBe(16000);
  });
  it("rechaza versiones duplicadas y fechas sin reglas", () => {
    expect(() => new RegistroReglas([HN_2026_V1, HN_2026_V1])).toThrow();
    expect(() => reg.vigente("2010-01-01")).toThrow();
    expect(() => reg.porVersion("no-existe")).toThrow();
  });
});

describe("parámetros oficiales dic-2026", () => {
  const ctx = { emisor, talonario: talonarioBase, reglas: R, fechaEmision: "2026-06-01T10:00:00", id: "p1" };
  const exo: BorradorDocumento = {
    ...borrador,
    consumidorFinal: false,
    cliente: { nombre: "ONG", rtn: "08019099999999" },
    lineas: [{ descripcion: "Salón", cantidad: 1, precio: 5000, impuesto: "EXONERADO" }],
  };

  it("exoneración: basta uno de OCE, constancia o registro SAG", () => {
    expect(() => prepararEmision(exo, ctx)).toThrow(/Orden de Compra Exenta/);
    expect(prepararEmision({ ...exo, exoneracion: { registroSag: "SAG-1" } }, ctx).documento.exoneracion?.registroSag).toBe("SAG-1");
    expect(() => prepararEmision({ ...exo, exoneracion: { ordenCompraExenta: "OCE-9" } }, ctx)).not.toThrow();
  });

  it("alícuota cero (exportación) va en su propia base sin ISV", () => {
    const t = calcularTotales([{ descripcion: "Café exportación", cantidad: 10, precio: 100, impuesto: "CERO" }], R);
    expect(t.bases.CERO).toBe(100000);
    expect(t.totalImpuestos).toBe(0);
  });

  it("el catálogo trae los tipos oficiales y sólo emite 01, 04, 06 y 07", () => {
    expect(R.tiposDocumento.map((t) => t.codigo).sort()).toEqual(["01", "04", "05", "06", "07", "08", "09", "10", "11", "12"]);
    expect(R.tiposDocumento.filter((t) => t.emitible).map((t) => t.codigo)).toEqual(["01", "04", "06", "07"]);
    const ticket = R.tiposDocumento.find((t) => t.clave === "TICKET")!;
    expect(ticket.codigo).toBe("09");
    expect(ticket.numeracionPropia?.patron.test("0900000001")).toBe(true);
    expect(ticket.numeracionPropia?.patron.test("0300000001")).toBe(false);
    expect(ticket.numeracionPropia?.patron.test("09000001")).toBe(false);
    expect(() => prepararEmision(borrador, { ...ctx, talonario: { ...talonarioBase, tipoDocumento: "08" } })).toThrow(/no emite/);
  });

  it("CAI: la autorización dura como máximo 1 año", () => {
    const base = { ...talonarioBase, fechaAutorizacion: "2026-01-10" };
    expect(validarTalonario({ ...base, fechaLimite: "2027-01-10" }, R)).toEqual([]);
    expect(validarTalonario({ ...base, fechaLimite: "2027-03-01" }, R).join()).toMatch(/1 año/);
  });

  it("CAI: el año es de calendario (fecha a fecha), también en año bisiesto", () => {
    const base = { ...talonarioBase, fechaAutorizacion: "2027-03-01" };
    expect(validarTalonario({ ...base, fechaLimite: "2028-03-01" }, R)).toEqual([]); // 366 días
    expect(validarTalonario({ ...base, fechaLimite: "2028-03-02" }, R).join()).toMatch(/1 año/);
    expect(sumarMeses("2028-02-29", 12)).toBe("2029-02-28");
  });

  it("alerta de vencimiento por defecto 2 meses antes (art. 59)", () => {
    expect(R.alertasPorDefecto.diasAntes).toBe(60);
    const t = { ...talonarioBase, alertaDias: R.alertasPorDefecto.diasAntes };
    expect(estadoTalonario(t, "2026-11-05").nivel).toBe("aviso");
    expect(estadoTalonario(t, "2026-10-01").nivel).toBe("ok");
  });

  it("la versión electrónica 739-2026 está preparada pero nunca se elige como vigente", () => {
    expect(registroReglas.porVersion("hn-2027-e1").activa).toBe(false);
    expect(registroReglas.porVersion("hn-2027-e1").electronica?.campos.map((c) => c.clave)).toEqual([
      "caee",
      "firma",
      "urlValidacion",
      "estadoTransmision",
    ]);
    expect(reglasVigentes("2027-06-01").version).toBe("hn-2026-v1");
    expect(registroReglas.porVersion("hn-2027-e1").vigenciaPendiente).toMatch(/Acuerdo/);
  });

  it("conserva documentos 5 años", () => {
    expect(R.conservacionAnios).toBe(5);
  });
});
