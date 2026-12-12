"use client";

import { useState } from "react";
import { useDatos } from "../datos-contexto";
import type { Talonario } from "@/dominio/tipos";
import { reglasVigentes } from "@/fiscal/reglas";
import { estadoTalonario, rangoFormateado, validarTalonario } from "@/fiscal/talonario";
import { advertenciaCai, normalizarCai } from "@/fiscal/numeracion";
import { nuevoId } from "@/datos/repositorio";
import { ahoraHN, fechaCorta, hoyHN, sumarDias } from "@/dominio/fechas";

export default function Talonarios() {
  const { talonarios, emisores, documentos, emisorActivo, repo, recargar } = useDatos();
  const hoy = hoyHN();
  const reglas = reglasVigentes(hoy);
  const [editando, setEditando] = useState<Talonario | null>(null);
  const [errores, setErrores] = useState<string[]>([]);
  const lista = talonarios.filter((t) => emisorActivo === "todos" || t.emisorId === emisorActivo);
  const nombre = (id: string) => emisores.find((e) => e.id === id)?.nombreComercial ?? "";
  const tipoNombre = (c: string) => reglas.tiposDocumento.find((t) => t.codigo === c)?.nombre ?? c;

  function nuevo() {
    const e = emisores.find((x) => x.id === emisorActivo) ?? emisores[0];
    if (!e) return;
    setErrores([]);
    setEditando({
      id: nuevoId("tal-"),
      emisorId: e.id,
      establecimiento: e.establecimientos[0]?.codigo ?? "000",
      puntoEmision: e.establecimientos[0]?.puntosEmision[0]?.codigo ?? "001",
      tipoDocumento: "01",
      cai: "",
      rangoInicial: 1,
      rangoFinal: 500,
      siguiente: 1,
      fechaAutorizacion: hoy,
      fechaLimite: sumarDias(hoy, 365),
      alertaPorcentaje: reglas.alertasPorDefecto.porcentajeRestante,
      alertaNumeros: reglas.alertasPorDefecto.numerosRestantes,
      alertaDias: reglas.alertasPorDefecto.diasAntes,
      creadoEn: ahoraHN(),
    });
  }

  async function guardar() {
    if (!editando) return;
    const t = { ...editando, cai: normalizarCai(editando.cai) };
    const err = validarTalonario(t, reglas);
    const choque = talonarios.find(
      (x) =>
        x.id !== t.id &&
        x.emisorId === t.emisorId &&
        x.establecimiento === t.establecimiento &&
        x.puntoEmision === t.puntoEmision &&
        x.tipoDocumento === t.tipoDocumento &&
        x.rangoInicial <= t.rangoFinal &&
        t.rangoInicial <= x.rangoFinal,
    );
    if (choque) err.push("El rango se traslapa con otro talonario del mismo punto de emisión y tipo.");
    const usados = documentos.filter((d) => d.talonarioId === t.id).map((d) => d.correlativo);
    if (usados.length && t.siguiente <= Math.max(...usados)) err.push("El siguiente correlativo no puede ser menor que uno ya emitido.");
    setErrores(err);
    if (err.length) return;
    await repo.talonarios.guardar(t);
    await recargar();
    setEditando(null);
  }

  if (editando) {
    const e = emisores.find((x) => x.id === editando.emisorId);
    const est = e?.establecimientos.find((x) => x.codigo === editando.establecimiento);
    const set = (c: Partial<Talonario>) => setEditando({ ...editando, ...c });
    const aviso = editando.cai ? advertenciaCai(editando.cai, reglas) : null;
    const num = (k: keyof Talonario, etiqueta: string) => (
      <label className="campo">
        {etiqueta}
        <input type="number" min="0" value={Number(editando[k])} name={k} onChange={(ev) => set({ [k]: Number(ev.target.value) } as Partial<Talonario>)} />
      </label>
    );
    return (
      <div>
        <h1>Talonario / autorización de impresión</h1>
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
              Negocio
              <select value={editando.emisorId} onChange={(ev) => set({ emisorId: ev.target.value })}>
                {emisores.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nombreComercial}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              Establecimiento
              <select value={editando.establecimiento} onChange={(ev) => set({ establecimiento: ev.target.value })}>
                {e?.establecimientos.map((x) => (
                  <option key={x.codigo} value={x.codigo}>
                    {x.codigo} · {x.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              Punto de emisión
              <select value={editando.puntoEmision} onChange={(ev) => set({ puntoEmision: ev.target.value })}>
                {est?.puntosEmision.map((x) => (
                  <option key={x.codigo} value={x.codigo}>
                    {x.codigo} · {x.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              Tipo de documento
              <select value={editando.tipoDocumento} onChange={(ev) => set({ tipoDocumento: ev.target.value })}>
                {reglas.tiposDocumento
                  .filter((t) => t.emitible)
                  .map((t) => (
                    <option key={t.codigo} value={t.codigo}>
                      {t.codigo} · {t.nombre}
                    </option>
                  ))}
              </select>
            </label>
            <label className="campo" style={{ gridColumn: "span 2" }}>
              CAI
              <input value={editando.cai} name="cai" placeholder={reglas.cai.ejemplo} onChange={(ev) => set({ cai: ev.target.value.toUpperCase() })} />
              {aviso && <span className="campo-error" style={{ color: "var(--ambar)" }}>{aviso}</span>}
            </label>
            {num("rangoInicial", "Rango inicial (correlativo)")}
            {num("rangoFinal", "Rango final (correlativo)")}
            {num("siguiente", "Siguiente a emitir")}
            <label className="campo">
              Fecha de autorización
              <input type="date" value={editando.fechaAutorizacion ?? ""} onChange={(ev) => set({ fechaAutorizacion: ev.target.value })} />
            </label>
            <label className="campo">
              Fecha límite de emisión
              <input type="date" value={editando.fechaLimite} name="fechaLimite" onChange={(ev) => set({ fechaLimite: ev.target.value })} />
            </label>
          </div>
          {editando.rangoFinal >= editando.rangoInicial && editando.rangoInicial > 0 && editando.rangoFinal < 1e8 && (
            <p className="suave chico mt">
              Rango: del {rangoFormateado(editando, reglas).inicial} al {rangoFormateado(editando, reglas).final}
            </p>
          )}
        </section>
        <section className="tarjeta mb">
          <h2 style={{ fontSize: 17 }}>Alertas</h2>
          <div className="grid grid-3">
            {num("alertaPorcentaje", "Avisar cuando quede ≤ % del rango (0 = no)")}
            {num("alertaNumeros", "Avisar cuando queden ≤ N números (0 = no)")}
            {num("alertaDias", "Avisar N días antes de la fecha límite")}
          </div>
          <p className="suave chico">El SAR recibe la solicitud de un nuevo CAI en los 2 meses previos a la fecha límite (art. 59).</p>
        </section>
        <div className="fila" style={{ justifyContent: "flex-end" }}>
          <button className="btn btn-secundario" onClick={() => setEditando(null)}>
            Cancelar
          </button>
          <button className="btn btn-primario" onClick={guardar}>
            Guardar talonario
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="fila entre mb">
        <h1 style={{ margin: 0 }}>Talonarios (CAI y rangos)</h1>
        <button className="btn btn-primario" onClick={nuevo} disabled={emisores.length === 0}>
          + Nuevo talonario
        </button>
      </div>
      <div className="tarjeta" style={{ padding: 0 }}>
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr>
                <th>Negocio / tipo</th>
                <th>CAI</th>
                <th>Rango autorizado</th>
                <th>Uso</th>
                <th>Fecha límite</th>
                <th>Estado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {lista.map((t) => {
                const est = estadoTalonario(t, hoy);
                const r = rangoFormateado(t, reglas);
                return (
                  <tr key={t.id} data-testid="fila-talonario">
                    <td>
                      <strong>{nombre(t.emisorId)}</strong>
                      <div className="chico suave">
                        {tipoNombre(t.tipoDocumento)} · {t.establecimiento}-{t.puntoEmision}
                      </div>
                    </td>
                    <td className="chico" style={{ wordBreak: "break-all", maxWidth: 170 }}>
                      {t.cai}
                    </td>
                    <td className="chico">
                      {r.inicial}
                      <br />
                      {r.final}
                    </td>
                    <td style={{ minWidth: 130 }}>
                      <div style={{ background: "#e8edf3", borderRadius: 4, height: 8, overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${Math.min(100, (est.usados / est.total) * 100)}%`,
                            height: "100%",
                            background: est.nivel === "ok" ? "var(--turquesa)" : est.nivel === "aviso" ? "var(--ambar)" : "var(--rojo)",
                          }}
                        />
                      </div>
                      <div className="chico suave">
                        {est.usados} usados · {est.restantes} restantes
                      </div>
                    </td>
                    <td className="chico">
                      {fechaCorta(t.fechaLimite)}
                      <div className="suave">{est.diasRestantes >= 0 ? `${est.diasRestantes} días` : "vencido"}</div>
                    </td>
                    <td>
                      <span className={`etiqueta etiqueta-${est.nivel}`}>{est.nivel === "ok" ? "Vigente" : est.nivel === "aviso" ? "Atención" : "Bloqueado"}</span>
                      {est.mensajes.map((m) => (
                        <div key={m} className="chico suave">
                          {m}
                        </div>
                      ))}
                    </td>
                    <td>
                      <button className="btn btn-secundario btn-chico" onClick={() => (setErrores([]), setEditando({ ...t }))}>
                        Editar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
