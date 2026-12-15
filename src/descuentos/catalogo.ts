import type { Repositorio } from "@/datos/repositorio";
import type { CatalogoDescuentos, TipoDescuentoLegal } from "./tipos";
import type { FuenteDescuentos } from "./fuentes";
import { validarCatalogo } from "./motor";
import { CATALOGO_SEMILLA } from "./semilla/hn-2026-12";

/**
 * Servicio del catálogo versionado. Cada cambio (manual o importado) crea
 * una versión nueva y la activa; las anteriores quedan en el historial y
 * los documentos guardan la copia del tipo que usaron.
 */
/**
 * Una semilla vieja activa (p. ej. "semilla-2026-12", sin verificar) cede su
 * lugar a la semilla actual; las versiones manuales o importadas se respetan.
 */
function usaSemillaActual(todas: CatalogoDescuentos[]): boolean {
  const activo = todas.find((c) => c.activo);
  return !activo || (activo.origen === "semilla" && activo.id !== CATALOGO_SEMILLA.id);
}

export async function catalogoActivo(repo: Repositorio): Promise<CatalogoDescuentos> {
  const todas = await repo.catalogosDescuento.listar();
  return usaSemillaActual(todas) ? CATALOGO_SEMILLA : todas.find((c) => c.activo)!;
}

export async function historial(repo: Repositorio): Promise<CatalogoDescuentos[]> {
  const todas = await repo.catalogosDescuento.listar();
  const semilla = usaSemillaActual(todas);
  const lista = todas
    .filter((c) => c.id !== CATALOGO_SEMILLA.id)
    .map((c) => (semilla ? { ...c, activo: false } : c));
  const guardada = todas.find((c) => c.id === CATALOGO_SEMILLA.id);
  return [{ ...(guardada ?? CATALOGO_SEMILLA), activo: semilla || !!guardada?.activo }, ...lista].sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
}

export async function guardarVersion(
  repo: Repositorio,
  tipos: TipoDescuentoLegal[],
  datos: { origen: CatalogoDescuentos["origen"]; procedencia: string; descripcion: string; ahora: string },
): Promise<CatalogoDescuentos> {
  const errores = validarCatalogo(tipos);
  if (errores.length) throw new Error(errores.join(" "));
  const sello = datos.ahora.replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
  const existentes = await repo.catalogosDescuento.listar();
  let id = `${datos.origen}-${sello}`;
  for (let n = 2; existentes.some((c) => c.id === id); n++) id = `${datos.origen}-${sello}-${n}`;
  for (const c of existentes.filter((x) => x.activo)) await repo.catalogosDescuento.guardar({ ...c, activo: false });
  const nuevo: CatalogoDescuentos = { id, origen: datos.origen, procedencia: datos.procedencia, descripcion: datos.descripcion, creadoEn: datos.ahora, activo: true, tipos };
  await repo.catalogosDescuento.guardar(nuevo);
  return nuevo;
}

export async function importarDesde(repo: Repositorio, fuente: FuenteDescuentos, ahora: string, descripcion?: string) {
  const tipos = await fuente.cargar();
  return guardarVersion(repo, tipos, {
    origen: fuente.origen,
    procedencia: fuente.procedencia,
    descripcion: descripcion ?? `Importado desde ${fuente.procedencia}`,
    ahora,
  });
}

export async function activarVersion(repo: Repositorio, id: string) {
  const todas = await historial(repo);
  const objetivo = todas.find((c) => c.id === id);
  if (!objetivo) throw new Error(`No existe la versión ${id}`);
  for (const c of todas) await repo.catalogosDescuento.guardar({ ...c, activo: c.id === id });
}
