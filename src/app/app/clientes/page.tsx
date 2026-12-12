"use client";

import { useState } from "react";
import { useDatos } from "../datos-contexto";
import type { Cliente } from "@/dominio/tipos";
import { reglasVigentes } from "@/fiscal/reglas";
import { normalizarRtn, validarRtn } from "@/fiscal/numeracion";
import { nuevoId } from "@/datos/repositorio";
import { hoyHN } from "@/dominio/fechas";

export default function Clientes() {
  const { clientes, repo, recargar } = useDatos();
  const reglas = reglasVigentes(hoyHN());
  const [c, setC] = useState<Cliente | null>(null);
  const [error, setError] = useState("");

  async function guardar() {
    if (!c) return;
    if (!c.nombre.trim()) return setError("Falta el nombre o razón social.");
    const rtn = c.rtn?.trim() ? normalizarRtn(c.rtn) : undefined;
    if (rtn) {
      const e = validarRtn(rtn, reglas);
      if (e) return setError(e);
    }
    await repo.clientes.guardar({ ...c, rtn });
    await recargar();
    setC(null);
    setError("");
  }

  return (
    <div>
      <div className="fila entre mb">
        <h1 style={{ margin: 0 }}>Clientes</h1>
        <button className="btn btn-primario" onClick={() => setC({ id: nuevoId("cli-"), nombre: "" })}>
          + Nuevo cliente
        </button>
      </div>
      {c && (
        <section className="tarjeta mb">
          {error && <p className="aviso aviso-error">{error}</p>}
          <div className="grid grid-3">
            <label className="campo">
              Nombre o razón social
              <input value={c.nombre} name="nombre" onChange={(e) => setC({ ...c, nombre: e.target.value })} />
            </label>
            <label className="campo">
              RTN (opcional, 14 dígitos)
              <input value={c.rtn ?? ""} name="rtn" inputMode="numeric" onChange={(e) => setC({ ...c, rtn: e.target.value })} />
            </label>
            <label className="campo">
              Correo
              <input value={c.correo ?? ""} onChange={(e) => setC({ ...c, correo: e.target.value })} />
            </label>
            <label className="campo" style={{ gridColumn: "1 / -1" }}>
              Dirección
              <input value={c.direccion ?? ""} onChange={(e) => setC({ ...c, direccion: e.target.value })} />
            </label>
            {reglas.exoneracion.campos.map((f) => (
              <label key={f.clave} className="campo">
                {f.etiqueta} (si es exonerado)
                <input
                  value={c.exoneracion?.[f.clave] ?? ""}
                  onChange={(e) => setC({ ...c, exoneracion: { ...(c.exoneracion ?? {}), [f.clave]: e.target.value } })}
                />
              </label>
            ))}
          </div>
          <div className="fila mt" style={{ justifyContent: "flex-end" }}>
            <button className="btn btn-secundario" onClick={() => (setC(null), setError(""))}>
              Cancelar
            </button>
            <button className="btn btn-primario" onClick={guardar}>
              Guardar
            </button>
          </div>
        </section>
      )}
      <div className="tarjeta" style={{ padding: 0 }}>
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>RTN</th>
                <th>Dirección</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {clientes.map((x) => (
                <tr key={x.id}>
                  <td>
                    {x.nombre}
                    {x.exoneracion && Object.values(x.exoneracion).some(Boolean) && <span className="etiqueta" style={{ marginLeft: 6 }}>Exonerado</span>}
                  </td>
                  <td>{x.rtn ?? "—"}</td>
                  <td className="chico">{x.direccion}</td>
                  <td>
                    <button className="btn btn-secundario btn-chico" onClick={() => setC({ ...x })}>
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
