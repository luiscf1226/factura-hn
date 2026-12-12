"use client";

import { useState } from "react";
import { useDatos } from "../datos-contexto";
import type { Emisor, Establecimiento, GiroClave, Producto } from "@/dominio/tipos";
import { LISTA_GIROS, PLANTILLAS } from "@/plantillas/giros";
import { reglasVigentes } from "@/fiscal/reglas";
import { normalizarRtn, validarRtn } from "@/fiscal/numeracion";
import { validarEmisor } from "@/dominio/emisor";
import { nuevoId } from "@/datos/repositorio";
import { ahoraHN, hoyHN } from "@/dominio/fechas";

const reglas = reglasVigentes(hoyHN());

function nuevoEmisor(giro: GiroClave): Emisor {
  return {
    id: nuevoId("emi-"),
    rtn: "",
    razonSocial: "",
    nombreComercial: "",
    giro,
    direccion: "",
    telefono: "",
    correo: "",
    establecimientos: [{ codigo: "000", nombre: "Casa matriz", direccion: "", puntosEmision: [{ codigo: "001", nombre: "Caja 1" }] }],
    productos: PLANTILLAS[giro].productos.map((p) => ({ ...p, id: nuevoId("p-") })),
    imprenta: { nombre: "", rtn: "", certificado: "" },
    creadoEn: ahoraHN(),
  };
}

export default function Emisores() {
  const { emisores, repo, recargar } = useDatos();
  const [editando, setEditando] = useState<Emisor | null>(null);
  const [errores, setErrores] = useState<string[]>([]);

  async function guardar() {
    if (!editando) return;
    const e = { ...editando, rtn: normalizarRtn(editando.rtn), imprenta: { ...editando.imprenta, rtn: normalizarRtn(editando.imprenta.rtn) } };
    const err = validarEmisor(e);
    setErrores(err);
    if (err.length) return;
    await repo.emisores.guardar(e);
    await recargar();
    setEditando(null);
  }

  if (editando) return <FormEmisor e={editando} set={setEditando} errores={errores} onGuardar={guardar} onCancelar={() => (setEditando(null), setErrores([]))} />;

  return (
    <div>
      <div className="fila entre mb">
        <h1 style={{ margin: 0 }}>Negocios (emisores)</h1>
        <div className="fila">
          {LISTA_GIROS.map((g) => (
            <button key={g.clave} className="btn btn-secundario btn-chico" onClick={() => setEditando(nuevoEmisor(g.clave))}>
              + {g.icono} {g.nombre}
            </button>
          ))}
        </div>
      </div>
      {emisores.length === 0 && <p className="suave">Aún no hay negocios. Elija un giro para empezar con su plantilla.</p>}
      <div className="grid grid-2">
        {emisores.map((e) => (
          <div key={e.id} className="tarjeta">
            <div className="fila entre">
              <h2 style={{ fontSize: 18, margin: 0 }}>
                {PLANTILLAS[e.giro].icono} {e.nombreComercial}
              </h2>
              <button className="btn btn-secundario btn-chico" onClick={() => setEditando(structuredClone(e))}>
                Editar
              </button>
            </div>
            <div className="chico">{e.razonSocial}</div>
            <div className="chico suave">RTN {e.rtn} · {PLANTILLAS[e.giro].nombre}</div>
            <div className="chico mt">
              {e.establecimientos.map((est) => (
                <div key={est.codigo}>
                  <strong>{est.codigo}</strong> {est.nombre} · puntos {est.puntosEmision.map((p) => p.codigo).join(", ")}
                </div>
              ))}
            </div>
            <div className="chico suave mt">{e.productos.length} productos/servicios en catálogo</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FormEmisor({
  e,
  set,
  errores,
  onGuardar,
  onCancelar,
}: {
  e: Emisor;
  set: (e: Emisor) => void;
  errores: string[];
  onGuardar: () => void;
  onCancelar: () => void;
}) {
  const campo = (k: keyof Emisor, etiqueta: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="campo">
      {etiqueta}
      <input value={String(e[k] ?? "")} name={k} onChange={(ev) => set({ ...e, [k]: ev.target.value })} {...extra} />
    </label>
  );
  const setEst = (i: number, cambio: Partial<Establecimiento>) =>
    set({ ...e, establecimientos: e.establecimientos.map((x, j) => (j === i ? { ...x, ...cambio } : x)) });
  const setProd = (i: number, cambio: Partial<Producto>) => set({ ...e, productos: e.productos.map((x, j) => (j === i ? { ...x, ...cambio } : x)) });
  const rtnError = e.rtn ? validarRtn(e.rtn, reglas) : null;

  return (
    <div>
      <h1>{e.nombreComercial || "Nuevo negocio"}</h1>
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
            RTN (14 dígitos)
            <input value={e.rtn} name="rtn" inputMode="numeric" onChange={(ev) => set({ ...e, rtn: ev.target.value })} />
            {rtnError && <span className="campo-error">{rtnError}</span>}
          </label>
          {campo("razonSocial", "Razón social")}
          {campo("nombreComercial", "Nombre comercial")}
          <label className="campo">
            Giro
            <select value={e.giro} onChange={(ev) => set({ ...e, giro: ev.target.value as GiroClave })}>
              {LISTA_GIROS.map((g) => (
                <option key={g.clave} value={g.clave}>
                  {g.nombre}
                </option>
              ))}
            </select>
          </label>
          {campo("telefono", "Teléfono")}
          {campo("correo", "Correo (el notificado al SAR)", { type: "email" })}
          <label className="campo" style={{ gridColumn: "1 / -1" }}>
            Dirección de la casa matriz
            <input value={e.direccion} name="direccion" onChange={(ev) => set({ ...e, direccion: ev.target.value })} />
          </label>
        </div>
      </section>

      <section className="tarjeta mb">
        <h2 style={{ fontSize: 17 }}>Establecimientos y puntos de emisión</h2>
        <div style={{ display: "grid", gap: 10 }}>
          {e.establecimientos.map((est, i) => (
            <div key={i} className="grid" style={{ gridTemplateColumns: "90px 1fr 2fr 1.2fr auto", gap: 8, alignItems: "end" }}>
              <label className="campo">
                Código
                <input value={est.codigo} maxLength={3} onChange={(ev) => setEst(i, { codigo: ev.target.value })} />
              </label>
              <label className="campo">
                Nombre
                <input value={est.nombre} onChange={(ev) => setEst(i, { nombre: ev.target.value })} />
              </label>
              <label className="campo">
                Dirección
                <input value={est.direccion} onChange={(ev) => setEst(i, { direccion: ev.target.value })} />
              </label>
              <label className="campo">
                Puntos de emisión (códigos)
                <input
                  value={est.puntosEmision.map((p) => p.codigo).join(", ")}
                  onChange={(ev) =>
                    setEst(i, {
                      puntosEmision: ev.target.value
                        .split(",")
                        .map((c) => c.trim())
                        .filter(Boolean)
                        .map((c, k) => est.puntosEmision.find((p) => p.codigo === c) ?? { codigo: c, nombre: `Punto ${k + 1}` }),
                    })
                  }
                  placeholder="001, 002"
                />
              </label>
              <button className="btn btn-peligro btn-chico" onClick={() => set({ ...e, establecimientos: e.establecimientos.filter((_, j) => j !== i) })}>
                Quitar
              </button>
            </div>
          ))}
        </div>
        <button
          className="btn btn-secundario btn-chico mt"
          onClick={() =>
            set({
              ...e,
              establecimientos: [
                ...e.establecimientos,
                { codigo: String(e.establecimientos.length).padStart(3, "0"), nombre: "Sucursal", direccion: "", puntosEmision: [{ codigo: "001", nombre: "Caja 1" }] },
              ],
            })
          }
        >
          + Establecimiento
        </button>
        <p className="suave chico">La casa matriz es 000. Los códigos los asigna el SAR.</p>
      </section>

      <section className="tarjeta mb">
        <h2 style={{ fontSize: 17 }}>Catálogo de productos y servicios</h2>
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr>
                <th>Código</th>
                <th>Descripción</th>
                <th>Precio (L, sin ISV)</th>
                <th>Impuesto</th>
                {reglas.cargosAdicionales.map((c) => (
                  <th key={c.codigo}>{c.nombre}</th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {e.productos.map((p, i) => (
                <tr key={p.id}>
                  <td style={{ width: 110 }}>
                    <input value={p.codigo} onChange={(ev) => setProd(i, { codigo: ev.target.value })} />
                  </td>
                  <td>
                    <input value={p.descripcion} onChange={(ev) => setProd(i, { descripcion: ev.target.value })} />
                  </td>
                  <td style={{ width: 130 }}>
                    <input type="number" step="0.01" min="0" value={p.precio} onChange={(ev) => setProd(i, { precio: Number(ev.target.value) })} />
                  </td>
                  <td style={{ width: 170 }}>
                    <select value={p.impuesto} onChange={(ev) => setProd(i, { impuesto: ev.target.value })}>
                      {reglas.impuestos.map((imp) => (
                        <option key={imp.codigo} value={imp.codigo}>
                          {imp.nombre}
                        </option>
                      ))}
                    </select>
                  </td>
                  {reglas.cargosAdicionales.map((c) => (
                    <td key={c.codigo} style={{ textAlign: "center" }}>
                      <input
                        type="checkbox"
                        style={{ width: "auto" }}
                        checked={(p.cargos ?? []).includes(c.codigo)}
                        onChange={(ev) => setProd(i, { cargos: ev.target.checked ? [...(p.cargos ?? []), c.codigo] : (p.cargos ?? []).filter((x) => x !== c.codigo) })}
                      />
                    </td>
                  ))}
                  <td>
                    <button className="btn btn-peligro btn-chico" onClick={() => set({ ...e, productos: e.productos.filter((_, j) => j !== i) })}>
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          className="btn btn-secundario btn-chico mt"
          onClick={() => set({ ...e, productos: [...e.productos, { id: nuevoId("p-"), codigo: "", descripcion: "", precio: 0, impuesto: reglas.impuestos[0].codigo }] })}
        >
          + Producto
        </button>
      </section>

      <section className="tarjeta mb">
        <h2 style={{ fontSize: 17 }}>Imprenta (sólo si usa documentos preimpresos)</h2>
        <div className="grid grid-3">
          {(["nombre", "rtn", "certificado"] as const).map((k, i) => (
            <label key={k} className="campo">
              {reglas.camposImprenta[i]?.etiqueta ?? k}
              <input value={e.imprenta[k]} onChange={(ev) => set({ ...e, imprenta: { ...e.imprenta, [k]: ev.target.value } })} />
            </label>
          ))}
        </div>
      </section>

      <div className="fila" style={{ justifyContent: "flex-end" }}>
        <button className="btn btn-secundario" onClick={onCancelar}>
          Cancelar
        </button>
        <button className="btn btn-primario" onClick={onGuardar}>
          Guardar negocio
        </button>
      </div>
    </div>
  );
}
