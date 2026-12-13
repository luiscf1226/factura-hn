"use client";

import { useEffect, useState } from "react";
import { useDatos } from "../datos-contexto";
import type { CatalogoDescuentos, TipoDescuentoLegal } from "@/descuentos/tipos";
import { etiquetaCalculo, validarTipoDescuento } from "@/descuentos/motor";
import { ErrorImportacion, FuenteApi, FuenteCsv, FuenteJson, tiposACsv, type FuenteDescuentos } from "@/descuentos/fuentes";
import { activarVersion, guardarVersion, historial, importarDesde } from "@/descuentos/catalogo";
import { ahoraHN, fechaCorta, fechaHora, hoyHN } from "@/dominio/fechas";

const CATEGORIAS: Record<string, string> = {
  "tercera-edad": "Tercera edad (60–79)",
  "cuarta-edad": "Cuarta edad (80+)",
  jubilado: "Jubilado/pensionado",
  discapacidad: "Discapacidad",
  otro: "Otro",
};
const ESTADO: Record<string, string> = { verificado: "Verificado", verificar: "Verificar", ejemplo: "Ejemplo" };

function vacio(): TipoDescuentoLegal {
  return {
    codigo: "",
    nombre: "",
    categoria: "tercera-edad",
    rubro: "",
    calculo: { tipo: "porcentaje", porcentajeBp: 2500 },
    aplicaA: "base",
    documentosRespaldo: ["DNI"],
    vigenteDesde: hoyHN(),
    baseLegal: "",
    fuente: "",
    estado: "ejemplo",
    deducibleRentaBp: 5000,
  };
}

function descargar(nombre: string, contenido: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Descuentos() {
  const { repo, catalogo, recargar } = useDatos();
  const [versiones, setVersiones] = useState<CatalogoDescuentos[]>([]);
  const [editando, setEditando] = useState<{ t: TipoDescuentoLegal; original?: string } | null>(null);
  const [errores, setErrores] = useState<string[]>([]);
  const [mensaje, setMensaje] = useState("");
  const [texto, setTexto] = useState("");
  const [formato, setFormato] = useState<"json" | "csv" | "api">("csv");

  useEffect(() => {
    historial(repo).then(setVersiones);
  }, [repo, catalogo]);

  async function guardarTipo() {
    if (!editando) return;
    const e = validarTipoDescuento(editando.t);
    const dup = catalogo.tipos.some((x) => x.codigo === editando.t.codigo && x.codigo !== editando.original);
    if (dup) e.push("Ya existe un descuento con ese código.");
    setErrores(e);
    if (e.length) return;
    const tipos = editando.original
      ? catalogo.tipos.map((x) => (x.codigo === editando.original ? editando.t : x))
      : [...catalogo.tipos, editando.t];
    const v = await guardarVersion(repo, tipos, {
      origen: "manual",
      procedencia: "pantalla de administración",
      descripcion: `${editando.original ? "Editado" : "Agregado"}: ${editando.t.nombre}`,
      ahora: ahoraHN(),
    });
    await recargar();
    setEditando(null);
    setMensaje(`Guardado como versión ${v.id}.`);
  }

  async function quitar(codigo: string) {
    if (!confirm(`¿Quitar ${codigo} del catálogo? Se crea una versión nueva; los documentos ya emitidos no cambian.`)) return;
    const v = await guardarVersion(repo, catalogo.tipos.filter((x) => x.codigo !== codigo), {
      origen: "manual",
      procedencia: "pantalla de administración",
      descripcion: `Quitado: ${codigo}`,
      ahora: ahoraHN(),
    });
    await recargar();
    setMensaje(`Guardado como versión ${v.id}.`);
  }

  async function importar() {
    setErrores([]);
    setMensaje("");
    let fuente: FuenteDescuentos;
    if (formato === "api") fuente = new FuenteApi(texto.trim());
    else if (formato === "json") fuente = new FuenteJson(texto, "JSON pegado o subido");
    else fuente = new FuenteCsv(texto, "CSV pegado o subido");
    try {
      const v = await importarDesde(repo, fuente, ahoraHN());
      await recargar();
      setTexto("");
      setMensaje(`Importados ${v.tipos.length} descuentos como versión ${v.id} (activa).`);
    } catch (e) {
      setErrores(e instanceof ErrorImportacion ? e.errores : [(e as Error).message]);
    }
  }

  async function leerArchivo(f: File) {
    setFormato(f.name.toLowerCase().endsWith(".json") ? "json" : "csv");
    setTexto(await f.text());
  }

  if (editando) {
    const t = editando.t;
    const set = (c: Partial<TipoDescuentoLegal>) => setEditando({ ...editando, t: { ...t, ...c } });
    const pct = t.calculo.tipo === "porcentaje" ? t.calculo.porcentajeBp / 100 : 0;
    return (
      <div>
        <h1>{editando.original ? "Editar" : "Nuevo"} descuento de ley</h1>
        {errores.length > 0 && (
          <div className="aviso aviso-error mb" role="alert">
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {errores.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        )}
        <section className="tarjeta mb">
          <div className="grid grid-3">
            <label className="campo">
              Código
              <input value={t.codigo} name="codigo" onChange={(e) => set({ codigo: e.target.value.toUpperCase() })} placeholder="TE-RESTAURANTE" />
            </label>
            <label className="campo" style={{ gridColumn: "span 2" }}>
              Nombre
              <input value={t.nombre} name="nombre" onChange={(e) => set({ nombre: e.target.value })} />
            </label>
            <label className="campo">
              Beneficiario
              <select value={t.categoria} onChange={(e) => set({ categoria: e.target.value as TipoDescuentoLegal["categoria"] })}>
                {Object.entries(CATEGORIAS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              Rubro
              <input value={t.rubro} onChange={(e) => set({ rubro: e.target.value })} placeholder="restaurante, alojamiento…" />
            </label>
            <label className="campo">
              Tipo de cálculo
              <select
                value={t.calculo.tipo}
                onChange={(e) =>
                  set({ calculo: e.target.value === "monto" ? { tipo: "monto", montoCentavos: 10000 } : { tipo: "porcentaje", porcentajeBp: 2500 } })
                }
              >
                <option value="porcentaje">Porcentaje</option>
                <option value="monto">Monto fijo (L)</option>
              </select>
            </label>
            {t.calculo.tipo === "porcentaje" ? (
              <label className="campo">
                Porcentaje (%)
                <input
                  type="number"
                  step="0.01"
                  name="porcentaje"
                  value={pct}
                  onChange={(e) => set({ calculo: { tipo: "porcentaje", porcentajeBp: Math.round(Number(e.target.value) * 100), variantes: t.calculo.tipo === "porcentaje" ? t.calculo.variantes : undefined } })}
                />
              </label>
            ) : (
              <label className="campo">
                Monto (L)
                <input type="number" step="0.01" value={t.calculo.montoCentavos / 100} onChange={(e) => set({ calculo: { tipo: "monto", montoCentavos: Math.round(Number(e.target.value) * 100) } })} />
              </label>
            )}
            <label className="campo">
              Aplica a
              <select value={t.aplicaA} onChange={(e) => set({ aplicaA: e.target.value as "base" | "isv" })}>
                <option value="base">La base (antes del ISV)</option>
                <option value="isv">Sólo el ISV</option>
              </select>
            </label>
            <label className="campo">
              Tope por documento (L, vacío = sin tope)
              <input
                type="number"
                step="0.01"
                value={t.topeCentavos !== undefined ? t.topeCentavos / 100 : ""}
                onChange={(e) => set({ topeCentavos: e.target.value ? Math.round(Number(e.target.value) * 100) : undefined })}
              />
            </label>
            <label className="campo" style={{ gridColumn: "span 2" }}>
              Documentos de respaldo aceptados (separados por coma)
              <input
                value={t.documentosRespaldo.join(", ")}
                onChange={(e) =>
                  set({
                    documentosRespaldo: e.target.value
                      .split(",")
                      .map((x) => x.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="DNI, Carné SEDESOL"
              />
            </label>
            <label className="campo">
              Respaldo adicional
              <input value={t.respaldoAdicional ?? ""} onChange={(e) => set({ respaldoAdicional: e.target.value || undefined })} placeholder="Receta médica" />
            </label>
            <label className="campo">
              Vigente desde
              <input type="date" value={t.vigenteDesde} onChange={(e) => set({ vigenteDesde: e.target.value })} />
            </label>
            <label className="campo">
              Vigente hasta (opcional)
              <input type="date" value={t.vigenteHasta ?? ""} onChange={(e) => set({ vigenteHasta: e.target.value || undefined })} />
            </label>
            <label className="campo">
              % deducible de renta
              <input type="number" value={t.deducibleRentaBp / 100} onChange={(e) => set({ deducibleRentaBp: Math.round(Number(e.target.value) * 100) })} />
            </label>
            <label className="campo" style={{ gridColumn: "span 2" }}>
              Base legal
              <input value={t.baseLegal} onChange={(e) => set({ baseLegal: e.target.value })} />
            </label>
            <label className="campo">
              Estado
              <select value={t.estado} onChange={(e) => set({ estado: e.target.value as TipoDescuentoLegal["estado"] })}>
                {Object.entries(ESTADO).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo" style={{ gridColumn: "1 / -1" }}>
              Fuente (URL)
              <input value={t.fuente} onChange={(e) => set({ fuente: e.target.value })} />
            </label>
            <label className="campo" style={{ gridColumn: "1 / -1" }}>
              Nota
              <input value={t.nota ?? ""} onChange={(e) => set({ nota: e.target.value || undefined })} />
            </label>
          </div>
          {t.calculo.tipo === "porcentaje" && t.calculo.variantes?.length ? (
            <p className="suave chico mt">Variantes por día: {etiquetaCalculo(t)} (edítelas por importación CSV/JSON).</p>
          ) : null}
        </section>
        <div className="fila" style={{ justifyContent: "flex-end" }}>
          <button className="btn btn-secundario" onClick={() => (setEditando(null), setErrores([]))}>
            Cancelar
          </button>
          <button className="btn btn-primario" onClick={guardarTipo}>
            Guardar (crea versión nueva)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="fila entre mb">
        <div>
          <h1 style={{ margin: 0 }}>Descuentos de ley</h1>
          <span className="suave chico">
            Versión activa: <strong data-testid="catalogo-activo">{catalogo.id}</strong> · {catalogo.descripcion}
          </span>
        </div>
        <div className="fila">
          <button className="btn btn-secundario btn-chico" onClick={() => descargar(`${catalogo.id}.json`, JSON.stringify({ tipos: catalogo.tipos }, null, 2), "application/json")}>
            Exportar JSON
          </button>
          <button className="btn btn-secundario btn-chico" onClick={() => descargar(`${catalogo.id}.csv`, tiposACsv(catalogo.tipos), "text/csv")}>
            Exportar CSV
          </button>
          <button className="btn btn-primario btn-chico" onClick={() => (setErrores([]), setEditando({ t: vacio() }))}>
            + Agregar descuento
          </button>
        </div>
      </div>

      <div className="aviso aviso-ambar mb chico">
        Los porcentajes los fija la ley (Decretos 199-2006, 59-2023, 45-2025 y 160-2005) y los difunde SEDESOL. El sistema no los calcula por su cuenta: aplica
        esta configuración. Los valores iniciales se cotejaron con La Gaceta el 13-dic-2026 y están marcados <strong>Verificado</strong> (con su artículo). No se encontró fuente de que
        SEDESOL reembolse descuentos: el comercio los absorbe y deduce de la renta el 50 % (adulto mayor) o el 100 % (discapacidad).
      </div>

      {mensaje && <p className="aviso aviso-ok mb">{mensaje}</p>}
      {errores.length > 0 && (
        <div className="aviso aviso-error mb" role="alert">
          <strong>No se pudo importar:</strong>
          <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
            {errores.slice(0, 12).map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="tarjeta mb" style={{ padding: 0 }}>
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr>
                <th>Descuento</th>
                <th>Beneficiario</th>
                <th>Cálculo</th>
                <th>Aplica a / tope</th>
                <th>Respaldo</th>
                <th>Vigencia</th>
                <th>Estado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {catalogo.tipos.map((t) => (
                <tr key={t.codigo}>
                  <td>
                    <strong>{t.nombre}</strong>
                    <div className="chico suave">
                      {t.codigo} ·{" "}
                      {t.fuente ? (
                        <a href={t.fuente} target="_blank" rel="noopener noreferrer">
                          {t.baseLegal}
                        </a>
                      ) : (
                        t.baseLegal
                      )}
                    </div>
                  </td>
                  <td className="chico">{CATEGORIAS[t.categoria]}</td>
                  <td className="chico">{etiquetaCalculo(t)}</td>
                  <td className="chico">
                    {t.aplicaA === "base" ? "Base" : "ISV"}
                    <div className="suave">{t.topeCentavos ? `Tope L ${(t.topeCentavos / 100).toFixed(2)}` : "Sin tope"}</div>
                  </td>
                  <td className="chico">
                    {t.documentosRespaldo.join(" / ")}
                    {t.respaldoAdicional && <div className="suave">+ {t.respaldoAdicional}</div>}
                  </td>
                  <td className="chico">
                    {fechaCorta(t.vigenteDesde)}
                    {t.vigenteHasta ? ` – ${fechaCorta(t.vigenteHasta)}` : " –"}
                  </td>
                  <td>
                    <span className={`etiqueta ${t.estado === "verificado" ? "etiqueta-ok" : "etiqueta-aviso"}`}>{ESTADO[t.estado]}</span>
                  </td>
                  <td>
                    <div className="fila" style={{ flexWrap: "nowrap" }}>
                      <button className="btn btn-secundario btn-chico" onClick={() => (setErrores([]), setEditando({ t: structuredClone(t), original: t.codigo }))}>
                        Editar
                      </button>
                      <button className="btn btn-peligro btn-chico" onClick={() => quitar(t.codigo)} aria-label={`Quitar ${t.codigo}`}>
                        ×
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-2">
        <section className="tarjeta">
          <h2 style={{ fontSize: 17 }}>Cargar desde una fuente externa</h2>
          <div className="fila mb">
            {(["csv", "json", "api"] as const).map((f) => (
              <label key={f} className="fila" style={{ gap: 4 }}>
                <input type="radio" style={{ width: "auto" }} checked={formato === f} onChange={() => setFormato(f)} />
                {f === "api" ? "API (URL)" : f.toUpperCase()}
              </label>
            ))}
          </div>
          {formato !== "api" && (
            <input type="file" accept=".csv,.json,text/csv,application/json" className="mb" onChange={(e) => e.target.files?.[0] && leerArchivo(e.target.files[0])} />
          )}
          <textarea
            rows={formato === "api" ? 1 : 6}
            value={texto}
            name="importar"
            onChange={(e) => setTexto(e.target.value)}
            placeholder={formato === "api" ? "https://api.ejemplo.hn/descuentos.json" : formato === "csv" ? "codigo,nombre,categoria,rubro,tipo_calculo,valor,…" : '{ "tipos": [ … ] }'}
            style={{ fontFamily: "ui-monospace, monospace", fontSize: 12 }}
          />
          <div className="fila mt entre">
            <span className="suave chico">Reemplaza el catálogo con una versión nueva (la anterior queda en el historial).</span>
            <button className="btn btn-primario" onClick={importar} disabled={!texto.trim()}>
              Importar
            </button>
          </div>
          <p className="suave chico">
            Formato CSV: exporte el catálogo actual para ver las columnas. Variantes por día: <code>1-5:30|0,6:20</code>. Varios documentos: <code>DNI|Carné SEDESOL</code>.
          </p>
        </section>
        <section className="tarjeta">
          <h2 style={{ fontSize: 17 }}>Historial de versiones</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
            {versiones.map((v) => (
              <li key={v.id} className="fila entre" style={{ borderBottom: "1px solid var(--borde)", paddingBottom: 6 }}>
                <div className="chico">
                  <strong>{v.id}</strong> {v.activo && <span className="etiqueta etiqueta-ok">Activa</span>}
                  <div className="suave">
                    {v.descripcion} · {v.tipos.length} tipos · {fechaHora(v.creadoEn)}
                  </div>
                </div>
                {!v.activo && (
                  <button
                    className="btn btn-secundario btn-chico"
                    onClick={async () => {
                      await activarVersion(repo, v.id);
                      await recargar();
                      setMensaje(`Versión ${v.id} activada.`);
                    }}
                  >
                    Activar
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
