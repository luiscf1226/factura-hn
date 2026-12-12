// Flujo E2E: node e2e/flujo.mjs <URL base> [carpeta de capturas]
// Usa el Playwright preinstalado del entorno (no es dependencia del proyecto).
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "docs/capturas";
fs.mkdirSync(out, { recursive: true });

const pasos = [];
const ok = (m) => (pasos.push(m), console.log("✓", m));

async function flujo(viewport, sufijo) {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errores = [];
  p.on("pageerror", (e) => errores.push(e.message));
  p.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  const foto = (n) => p.screenshot({ path: `${out}/${n}-${sufijo}.png`, fullPage: true });

  const r = await p.goto(base + "/");
  if (r.status() !== 200) throw new Error(`Landing respondió ${r.status()}`);
  await p.getByRole("heading", { level: 1 }).waitFor();
  await foto("01-landing");
  ok(`[${sufijo}] landing 200`);

  await p.getByRole("button", { name: /Probar demo/ }).first().click();
  await p.waitForURL("**/app");
  await p.getByTestId("kpis").waitFor();
  ok(`[${sufijo}] Probar demo carga el panel`);

  // 1) Factura consumidor final
  await p.goto(base + "/app/documentos/nuevo?tipo=01");
  await p.locator("select[name=emisor]").selectOption("demo-resto");
  await p.locator("select[name=producto-0]").selectOption("resto-p2");
  await p.locator("input[name=cantidad-0]").fill("2");
  await p.getByRole("button", { name: "+ Agregar línea" }).click();
  await p.locator("select[name=producto-1]").selectOption("resto-p6");
  await p.locator("input[name=cantidad-1]").fill("3");
  await foto("02-emitir-factura");
  await p.getByTestId("emitir").click();
  await p.waitForURL("**/documentos/ver**");
  const t1 = await p.getByTestId("documento").innerText();
  if (!/CONSUMIDOR FINAL/.test(t1) || !/000-000-01|000-001-01/.test(t1)) throw new Error("Factura CF sin datos esperados");
  ok(`[${sufijo}] factura consumidor final emitida`);

  // 1b) Factura con descuento de ley (tercera edad)
  await p.goto(base + "/app/documentos/nuevo?tipo=01");
  await p.locator("select[name=emisor]").selectOption("demo-resto");
  await p.locator("select[name=producto-0]").selectOption("resto-p3");
  await p.locator("select[name=descuentoLegal]").selectOption("TE-RESTAURANTE");
  await p.locator("input[name=beneficiarioNombre]").fill("Juana Pérez");
  await p.locator("input[name=beneficiarioNumero]").fill("0801-1955-00077");
  await p.getByTestId("emitir").click();
  await p.waitForURL("**/documentos/ver**");
  const t1b = await p.getByTestId("documento").innerText();
  if (!/de ley: Tercera edad/.test(t1b)) throw new Error("Factura sin descuento de ley impreso");
  ok(`[${sufijo}] factura con descuento de ley emitida`);

  // 2) Factura con RTN y exoneración
  await p.goto(base + "/app/documentos/nuevo?tipo=01");
  await p.locator("select[name=emisor]").selectOption("demo-hotel");
  await p.locator("input[name=consumidorFinal]").uncheck();
  await p.locator("select[name=clienteGuardado]").selectOption("demo-c2");
  await p.locator("select[name=producto-0]").selectOption("hotel-p7");
  await p.locator("select[name=impuesto-0]").selectOption("EXONERADO");
  await p.getByTestId("exoneracion").waitFor();
  await p.locator("select[name=exoTipo]").selectOption("ordenCompraExenta");
  await p.locator("input[name=exoNumero]").fill("OCE-0801-2026-009876");
  await p.getByTestId("emitir").click();
  await p.waitForURL("**/documentos/ver**");
  const t2 = await p.getByTestId("documento").innerText();
  if (!/OCE-0801-2026-009876/.test(t2) || !/08019033334444/.test(t2)) throw new Error("Factura exonerada sin datos");
  const urlExonerada = p.url();
  ok(`[${sufijo}] factura con RTN y exoneración emitida`);

  // 3) Nota de crédito sobre la factura exonerada
  await p.getByRole("link", { name: /Emitir nota de crédito/ }).click();
  await p.waitForURL("**/documentos/nuevo**");
  await p.locator("input[name=precio-0]").fill("1000");
  await p.locator("input[name=motivo]").fill("Descuento posterior acordado");
  await p.getByTestId("emitir").click();
  await p.waitForURL("**/documentos/ver**");
  const t3 = await p.getByTestId("documento").innerText();
  if (!/NOTA DE CRÉDITO/.test(t3) || !/Documento que modifica/.test(t3)) throw new Error("NC sin referencia");
  ok(`[${sufijo}] nota de crédito emitida`);

  // 4) PDF / impresión
  await p.goto(urlExonerada);
  await p.getByTestId("documento").waitFor();
  await foto("03-impresion-factura");
  await p.emulateMedia({ media: "print" });
  if (sufijo === "desktop") await p.pdf({ path: `${out}/factura-exonerada.pdf`, format: "Letter", printBackground: true });
  await p.emulateMedia({ media: "screen" });
  ok(`[${sufijo}] vista de impresión abierta${sufijo === "desktop" ? " y PDF carta generado" : ""}`);

  // 5) Dashboard, talonarios
  await p.goto(base + "/app");
  await p.getByTestId("kpis").waitFor();
  await foto("04-panel");
  ok(`[${sufijo}] panel del mes`);
  await p.goto(base + "/app/talonarios");
  await p.getByTestId("fila-talonario").first().waitFor();
  await foto("05-talonarios");
  ok(`[${sufijo}] talonarios con alertas`);
  if (errores.length) throw new Error("Errores de consola: " + errores.join(" | "));
  if (await p.goto(base + "/app/descuentos").then((r) => r.status() === 200)) {
    await p.getByRole("heading", { level: 1 }).waitFor();
    await foto("06-descuentos");
    ok(`[${sufijo}] descuentos de ley`);
  }
  await b.close();
}

await flujo({ width: 1280, height: 800 }, "desktop");
await flujo({ width: 390, height: 844 }, "movil");
console.log(`\n${pasos.length} pasos OK en ${base}`);
