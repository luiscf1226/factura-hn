import { describe, expect, it } from "vitest";
import { calcularTotales } from "@/fiscal/calculo";
import { HN_2026_V1 as R } from "@/fiscal/reglas/hn-2026-v1";
import { prepararEmision, ErrorEmision } from "@/fiscal/emision";
import { datosDemo } from "@/datos/demo";
import { AlmacenMemoria, RepositorioLocal } from "@/datos/repositorio";
import { CATALOGO_SEMILLA, TIPOS_SEMILLA } from "@/descuentos/semilla/hn-2026-12";
import { diaSemana, estaVigente, porcentajeEnFecha, resolverAplicable, validarBeneficiario, validarCatalogo, validarTipoDescuento } from "@/descuentos/motor";
import { ErrorImportacion, FuenteApi, FuenteCsv, FuenteJson, parsearCsv, tiposACsv } from "@/descuentos/fuentes";
import { activarVersion, catalogoActivo, guardarVersion, historial, importarDesde } from "@/descuentos/catalogo";
import type { TipoDescuentoLegal } from "@/descuentos/tipos";

const tipo = (codigo: string) => TIPOS_SEMILLA.find((t) => t.codigo === codigo)!;
const linea = (precio: number, impuesto = "ISV15", extra = {}) => ({ descripcion: "x", cantidad: 1, precio, impuesto, ...extra });

describe("semilla de descuentos", () => {
  it("es válida, está verificada contra La Gaceta y trae la deducción de renta", () => {
    expect(validarCatalogo(TIPOS_SEMILLA)).toEqual([]);
    expect(TIPOS_SEMILLA.every((t) => t.estado === "verificado")).toBe(true);
    expect(tipo("TE-SALUD").calculo).toEqual({ tipo: "porcentaje", porcentajeBp: 2000 });
    expect(tipo("TE-RESTAURANTE").deducibleRentaBp).toBe(5000);
    expect(tipo("DIS-HOTEL").deducibleRentaBp).toBe(10000);
    expect(tipo("DIS-HOTEL").documentosRespaldo).toContain("Carné SEDESOL");
  });
});

describe("cálculo del descuento de ley (configuración, no código)", () => {
  it("porcentaje sobre la base: el ISV se calcula sobre la base descontada", () => {
    const d = resolverAplicable(tipo("TE-RESTAURANTE"), "2026-12-12");
    const t = calcularTotales([linea(400)], R, { descuentoLegal: d });
    expect(t.descuentosLegales).toBe(10000); // 25 % de 400
    expect(t.bases.ISV15).toBe(30000);
    expect(t.impuestos.ISV15).toBe(4500);
    expect(t.total).toBe(34500);
  });

  it("descuento comercial primero, luego el de ley", () => {
    const d = resolverAplicable(tipo("TE-RESTAURANTE"), "2026-12-12");
    const t = calcularTotales([linea(400, "ISV15", { descuento: 40 })], R, { descuentoLegal: d });
    expect(t.descuentos).toBe(4000);
    expect(t.descuentosLegales).toBe(9000); // 25 % de 360
    expect(t.bases.ISV15).toBe(27000);
  });

  it("variantes por día: hotel 30 % lunes a viernes, 20 % fin de semana", () => {
    expect(diaSemana("2026-12-12")).toBe(6); // sábado
    expect(porcentajeEnFecha(tipo("TE-ALOJAMIENTO"), "2026-12-12")).toBe(2000);
    expect(porcentajeEnFecha(tipo("TE-ALOJAMIENTO"), "2026-12-14")).toBe(3000);
  });

  it("aplica a ISV: reduce sólo el impuesto", () => {
    const t = calcularTotales([linea(1000)], R, { descuentoLegal: { codigo: "X", aplicaA: "isv", porcentajeBp: 10000 } });
    expect(t.bases.ISV15).toBe(100000);
    expect(t.impuestos.ISV15).toBe(0);
    expect(t.descuentosLegales).toBe(15000);
  });

  it("tope por documento", () => {
    const t = calcularTotales([linea(1000), linea(1000)], R, { descuentoLegal: { codigo: "X", aplicaA: "base", porcentajeBp: 2500, topeCentavos: 30000 } });
    expect(t.descuentosLegales).toBe(30000);
    expect(t.lineas.map((l) => l.descuentoLegal)).toEqual([25000, 5000]);
  });

  it("monto fijo y líneas excluidas", () => {
    const t = calcularTotales([linea(100, "ISV18", { aplicaDescuentoLegal: false }), linea(300)], R, {
      descuentoLegal: { codigo: "X", aplicaA: "base", montoCentavos: 5000 },
    });
    expect(t.lineas.map((l) => l.descuentoLegal)).toEqual([0, 5000]);
  });

  it("vigencia y validación", () => {
    const viejo: TipoDescuentoLegal = { ...tipo("TE-PASAJES"), vigenteHasta: "2025-12-31" };
    expect(estaVigente(viejo, "2026-01-01")).toBe(false);
    expect(() => resolverAplicable(viejo, "2026-01-01")).toThrow(/no está vigente/);
    expect(validarTipoDescuento({ ...tipo("TE-PASAJES"), calculo: { tipo: "porcentaje", porcentajeBp: 12000 } }).join()).toMatch(/porcentaje/);
    expect(validarCatalogo([tipo("TE-PASAJES"), tipo("TE-PASAJES")]).join()).toMatch(/repetido/);
  });

  it("exige beneficiario con documento de respaldo aceptado", () => {
    expect(validarBeneficiario(tipo("DIS-HOTEL"), { nombre: "Ana", tipoDocumento: "DNI", numeroDocumento: "1" }).join()).toMatch(/Carné SEDESOL/);
    expect(validarBeneficiario(tipo("DIS-HOTEL"), { nombre: "Ana", tipoDocumento: "Carné SEDESOL", numeroDocumento: "D-1" })).toEqual([]);
  });
});

describe("emisión con descuento de ley", () => {
  const d = datosDemo("2026-12-12T10:00:00");
  const emisor = d.emisores[1];
  const talonario = d.talonarios.find((t) => t.id === "demo-t-resto-01")!;
  const base = {
    talonarioId: talonario.id,
    consumidorFinal: true,
    cliente: { nombre: "" },
    lineas: [linea(185), linea(55, "ISV18")],
  };
  const ctx = { emisor, talonario, reglas: R, fechaEmision: "2026-12-12T13:00:00", id: "dl1" };

  it("guarda la configuración usada, el beneficiario y el monto deducible", () => {
    const r = prepararEmision(
      { ...base, descuentoLegal: { catalogoId: CATALOGO_SEMILLA.id, tipo: tipo("TE-RESTAURANTE"), beneficiario: { nombre: "Rosa Díaz", tipoDocumento: "DNI", numeroDocumento: "0801-1950-00001" } } },
      ctx,
    );
    const dl = r.documento.descuentoLegal!;
    expect(dl.monto).toBe(4625 + 1375);
    expect(dl.deducibleRenta).toBe(3000);
    expect(dl.aplicado.porcentajeBp).toBe(2500);
    expect(dl.tipo.baseLegal).toMatch(/199-2006/);
  });

  it("sin datos del beneficiario no emite", () => {
    expect(() =>
      prepararEmision({ ...base, descuentoLegal: { catalogoId: "x", tipo: tipo("TE-RESTAURANTE"), beneficiario: { nombre: "", tipoDocumento: "", numeroDocumento: "" } } }, ctx),
    ).toThrow(ErrorEmision);
  });
});

describe("fuentes intercambiables y catálogo versionado", () => {
  it("JSON: importa y valida", async () => {
    const tipos = await new FuenteJson(JSON.stringify({ tipos: TIPOS_SEMILLA.slice(0, 2) })).cargar();
    expect(tipos).toHaveLength(2);
    await expect(new FuenteJson("{").cargar()).rejects.toBeInstanceOf(ErrorImportacion);
    await expect(new FuenteJson(JSON.stringify([{ codigo: "X" }])).cargar()).rejects.toThrow(/nombre/);
  });

  it("CSV: ida y vuelta conserva los datos (incluidas variantes y comillas)", async () => {
    const csv = tiposACsv(TIPOS_SEMILLA);
    const tipos = await new FuenteCsv(csv).cargar();
    expect(tipos).toHaveLength(TIPOS_SEMILLA.length);
    const hotel = tipos.find((t) => t.codigo === "TE-ALOJAMIENTO")!;
    expect(porcentajeEnFecha(hotel, "2026-12-12")).toBe(2000);
    expect(tipos.find((t) => t.codigo === "DIS-SALUD")!.nota).toMatch(/especialistas 25 %, cirugías/);
    expect(tipos.find((t) => t.codigo === "CE-RESTAURANTE")!.baseLegal).toMatch(/La Gaceta 36,460/);
  });

  it("CSV con punto y coma y tope", async () => {
    const csv = "codigo;nombre;categoria;rubro;valor;aplica_a;tope;documentos_respaldo;vigente_desde;base_legal;estado;deducible_renta_pct\nEJ-1;Ejemplo;otro;restaurante;10;base;500;DNI;2026-01-01;Ejemplo;ejemplo;0";
    const [t] = await new FuenteCsv(csv).cargar();
    expect(t.topeCentavos).toBe(50000);
    expect(parsearCsv('a,"b,""c"""\n1,2')).toEqual([["a", 'b,"c"'], ["1", "2"]]);
  });

  it("API: usa el mismo formato y reporta errores HTTP", async () => {
    const ok = new FuenteApi("https://api.ejemplo/descuentos", async () => new Response(JSON.stringify(TIPOS_SEMILLA.slice(0, 1))));
    expect(await ok.cargar()).toHaveLength(1);
    const mal = new FuenteApi("https://api.ejemplo/descuentos", async () => new Response("", { status: 503 }));
    await expect(mal.cargar()).rejects.toThrow(/503/);
  });

  it("cada carga crea una versión nueva y activa; se puede volver a una anterior", async () => {
    const repo = new RepositorioLocal(new AlmacenMemoria());
    expect((await catalogoActivo(repo)).id).toBe("semilla-2026-12-13");
    const modificado = TIPOS_SEMILLA.map((t) => (t.codigo === "TE-RESTAURANTE" ? { ...t, calculo: { tipo: "porcentaje" as const, porcentajeBp: 3000 } } : t));
    const v1 = await guardarVersion(repo, modificado, { origen: "manual", procedencia: "pantalla", descripcion: "Ajuste", ahora: "2026-12-12T18:30:00" });
    expect((await catalogoActivo(repo)).id).toBe(v1.id);
    const v2 = await importarDesde(repo, new FuenteCsv(tiposACsv(TIPOS_SEMILLA)), "2026-12-12T18:31:00");
    expect(v2.origen).toBe("csv");
    expect((await historial(repo)).filter((c) => c.activo).map((c) => c.id)).toEqual([v2.id]);
    await activarVersion(repo, v1.id);
    expect((await catalogoActivo(repo)).tipos.find((t) => t.codigo === "TE-RESTAURANTE")!.calculo).toEqual({ tipo: "porcentaje", porcentajeBp: 3000 });
    await expect(guardarVersion(repo, [{ ...TIPOS_SEMILLA[0], nombre: "" }], { origen: "manual", procedencia: "", descripcion: "", ahora: "2026-12-12T19:00:00" })).rejects.toThrow();
  });
});

describe("semilla vieja guardada en el navegador", () => {
  it("una semilla anterior activa cede a la semilla verificada; una versión manual se respeta", async () => {
    const repo = new RepositorioLocal(new AlmacenMemoria());
    const vieja = { ...CATALOGO_SEMILLA, id: "semilla-2026-12", creadoEn: "2026-12-12T00:00:00", activo: true };
    await repo.catalogosDescuento.guardar(vieja);
    expect((await catalogoActivo(repo)).id).toBe(CATALOGO_SEMILLA.id);
    expect((await historial(repo)).filter((c) => c.activo).map((c) => c.id)).toEqual([CATALOGO_SEMILLA.id]);
    const manual = await guardarVersion(repo, TIPOS_SEMILLA, { origen: "manual", procedencia: "pantalla", descripcion: "Mío", ahora: "2026-12-14T08:00:00" });
    expect((await catalogoActivo(repo)).id).toBe(manual.id);
  });
});

describe("reporte del mes", () => {
  it("suma descuentos de ley y deducible de renta", async () => {
    const { resumenMes } = await import("@/dominio/resumen");
    const d = datosDemo("2026-12-12T10:00:00");
    const r = resumenMes(d.documentos, "2026-12");
    const conDl = d.documentos.filter((x) => x.descuentoLegal);
    expect(conDl.length).toBeGreaterThan(0);
    expect(r.descuentosLegales).toBe(conDl.reduce((s, x) => s + x.descuentoLegal!.monto, 0));
    expect(r.deducibleRenta).toBeGreaterThan(0);
  });
});
