import { describe, expect, it } from "vitest";
import { datosDemo, cargarDemo } from "@/datos/demo";
import { AlmacenMemoria, RepositorioLocal } from "@/datos/repositorio";
import { prepararEmision } from "@/fiscal/emision";
import { reglasVigentes } from "@/fiscal/reglas";

describe("datos demo y repositorio", () => {
  it("genera hotel, restaurante y documentos válidos en el mes", () => {
    const d = datosDemo("2026-12-12T10:00:00");
    expect(d.emisores).toHaveLength(2);
    expect(d.documentos.length).toBeGreaterThanOrEqual(10);
    expect(d.documentos.every((x) => x.fechaEmision.startsWith("2026-12"))).toBe(true);
    expect(d.documentos.some((x) => x.tipoDocumento === "06" && x.referencia?.numero)).toBe(true);
    expect(d.documentos.some((x) => x.totales.bases.EXONERADO > 0)).toBe(true);
  });

  it("funciona el día 1 del mes", () => {
    const d = datosDemo("2026-12-01T08:00:00");
    expect(d.documentos.every((x) => x.fechaEmision.startsWith("2026-12-01"))).toBe(true);
  });

  it("emitir guarda documento y avanza talonario; rechaza correlativo repetido", async () => {
    const repo = new RepositorioLocal(new AlmacenMemoria());
    await cargarDemo(repo, "2026-12-12T10:00:00");
    const t = (await repo.talonarios.obtener("demo-t-resto-01"))!;
    const e = (await repo.emisores.obtener("demo-resto"))!;
    const reglas = reglasVigentes("2026-12-12");
    const b = { talonarioId: t.id, consumidorFinal: true, cliente: { nombre: "" }, lineas: [{ descripcion: "Café", cantidad: 1, precio: 30, impuesto: "ISV15" }] };
    const r = prepararEmision(b, { emisor: e, talonario: t, reglas, fechaEmision: "2026-12-12T10:05:00", id: "n1" });
    await repo.emitir(r.documento, r.talonario);
    expect((await repo.talonarios.obtener(t.id))!.siguiente).toBe(t.siguiente + 1);
    await expect(repo.emitir({ ...r.documento, id: "n2" }, r.talonario)).rejects.toThrow();
  });
});

describe("validación de emisor", () => {
  it("valida RTN de 14 dígitos y códigos de establecimiento", async () => {
    const { validarEmisor } = await import("@/dominio/emisor");
    const { HN_2026_V1 } = await import("@/fiscal/reglas/hn-2026-v1");
    const e = datosDemo("2026-12-12T10:00:00").emisores[0];
    expect(validarEmisor(e, HN_2026_V1)).toEqual([]);
    expect(validarEmisor({ ...e, rtn: "123" }, HN_2026_V1).join()).toMatch(/14 dígitos/);
    expect(validarEmisor({ ...e, establecimientos: [{ ...e.establecimientos[0], codigo: "1" }] }, HN_2026_V1).join()).toMatch(/3 dígitos/);
  });
  it("los talonarios demo respetan la vigencia máxima de 1 año", async () => {
    const { validarTalonario } = await import("@/fiscal/talonario");
    const { HN_2026_V1 } = await import("@/fiscal/reglas/hn-2026-v1");
    for (const t of datosDemo("2026-12-12T10:00:00").talonarios) expect(validarTalonario(t, HN_2026_V1)).toEqual([]);
  });
});
