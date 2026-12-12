"use client";

import Link from "next/link";
import { useState } from "react";
import { useDatos } from "../datos-contexto";
import { reglasPorVersion, reglasVigentes } from "@/fiscal/reglas";
import { formatoLempiras } from "@/fiscal/dinero";
import { fechaCorta, hoyHN } from "@/dominio/fechas";

export default function Documentos() {
  const { documentos, emisores, emisorActivo } = useDatos();
  const [tipo, setTipo] = useState("");
  const [buscar, setBuscar] = useState("");
  const reglas = reglasVigentes(hoyHN());
  const lista = documentos.filter(
    (d) =>
      (emisorActivo === "todos" || d.emisorId === emisorActivo) &&
      (!tipo || d.tipoDocumento === tipo) &&
      (!buscar || `${d.numero} ${d.cliente.nombre} ${d.cliente.rtn ?? ""}`.toLowerCase().includes(buscar.toLowerCase())),
  );
  const nombreEmisor = (id: string) => emisores.find((e) => e.id === id)?.nombreComercial ?? "";

  return (
    <div>
      <div className="fila entre mb">
        <h1 style={{ margin: 0 }}>Documentos emitidos</h1>
        <div className="fila">
          {reglas.tiposDocumento.filter((t) => t.emitible).map((t) => (
            <Link key={t.codigo} href={`/app/documentos/nuevo?tipo=${t.codigo}`} className={`btn btn-chico ${t.clave === "FACTURA" ? "btn-primario" : "btn-secundario"}`}>
              + {t.nombre}
            </Link>
          ))}
        </div>
      </div>
      <div className="fila mb">
        <input placeholder="Buscar por número, cliente o RTN" value={buscar} onChange={(e) => setBuscar(e.target.value)} style={{ maxWidth: 320 }} />
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} style={{ width: "auto" }} aria-label="Tipo">
          <option value="">Todos los tipos</option>
          {reglas.tiposDocumento.map((t) => (
            <option key={t.codigo} value={t.codigo}>
              {t.nombre}
            </option>
          ))}
        </select>
      </div>
      <div className="tarjeta" style={{ padding: 0 }}>
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr>
                <th>Número</th>
                <th>Tipo</th>
                <th>Fecha</th>
                <th>Negocio</th>
                <th>Cliente</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {lista.length === 0 && (
                <tr>
                  <td colSpan={6} className="suave">
                    No hay documentos.
                  </td>
                </tr>
              )}
              {lista.map((d) => {
                const t = reglasPorVersion(d.reglasVersion).tiposDocumento.find((x) => x.codigo === d.tipoDocumento);
                return (
                  <tr key={d.id}>
                    <td>
                      <Link href={`/app/documentos/ver?id=${d.id}`} style={{ fontVariantNumeric: "tabular-nums", fontWeight: 600 }}>
                        {d.numero}
                      </Link>
                    </td>
                    <td>
                      <span className={`etiqueta ${t?.signoVentas === -1 ? "etiqueta-aviso" : ""}`}>{t?.nombre}</span>
                    </td>
                    <td>{fechaCorta(d.fechaEmision)}</td>
                    <td className="chico">{nombreEmisor(d.emisorId)}</td>
                    <td className="chico">
                      {d.cliente.nombre}
                      {d.cliente.rtn && <div className="suave">RTN {d.cliente.rtn}</div>}
                    </td>
                    <td className="num">{formatoLempiras(d.totales.total)}</td>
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
