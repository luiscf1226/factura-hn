"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useDatos } from "./datos-contexto";
import { alertasTalonarios, resumenMes } from "@/dominio/resumen";
import { hoyHN, nombreMes, fechaCorta } from "@/dominio/fechas";
import { formatoLempiras } from "@/fiscal/dinero";
import { reglasVigentes, reglasPorVersion } from "@/fiscal/reglas";
import { BotonProbarDemo } from "@/componentes/boton-demo";

export default function Panel() {
  const { emisores, talonarios, documentos, emisorActivo } = useDatos();
  const hoy = hoyHN();
  const [mes, setMes] = useState(hoy.slice(0, 7));
  const reglas = reglasVigentes(hoy);

  const docs = useMemo(
    () => documentos.filter((d) => emisorActivo === "todos" || d.emisorId === emisorActivo),
    [documentos, emisorActivo],
  );
  const tals = talonarios.filter((t) => emisorActivo === "todos" || t.emisorId === emisorActivo);
  const r = resumenMes(docs, mes);
  const alertas = alertasTalonarios(tals, hoy);
  const meses = Array.from(new Set([hoy.slice(0, 7), ...documentos.map((d) => d.fechaEmision.slice(0, 7))])).sort().reverse();
  const nombreEmisor = (id: string) => emisores.find((e) => e.id === id)?.nombreComercial ?? "";

  if (emisores.length === 0) {
    return (
      <div className="tarjeta" style={{ maxWidth: 620, margin: "40px auto", textAlign: "center" }}>
        <h1>Bienvenido a FacturaHN</h1>
        <p className="suave">Todavía no hay negocios registrados en este navegador. Cargue la demo con un hotel y un restaurante, o registre su negocio.</p>
        <div className="fila" style={{ justifyContent: "center" }}>
          <BotonProbarDemo />
          <Link href="/app/emisores" className="btn btn-secundario">
            Registrar mi negocio
          </Link>
        </div>
      </div>
    );
  }

  const tarjetas = [
    { titulo: "Ventas netas (sin ISV)", valor: formatoLempiras(r.ventasNetas), id: "ventas" },
    ...reglas.impuestos
      .filter((i) => i.tasaBp > 0)
      .map((i) => ({ titulo: i.etiquetaImpuesto ?? i.nombre, valor: formatoLempiras(r.impuestos[i.codigo] ?? 0), id: i.codigo })),
    ...reglas.impuestos
      .filter((i) => i.tasaBp === 0)
      .map((i) => ({ titulo: i.etiquetaBase, valor: formatoLempiras(r.bases[i.codigo] ?? 0), id: i.codigo })),
    ...reglas.cargosAdicionales
      .filter((c) => r.cargos[c.codigo])
      .map((c) => ({ titulo: c.nombre, valor: formatoLempiras(r.cargos[c.codigo] ?? 0), id: c.codigo })),
    { titulo: "Total facturado", valor: formatoLempiras(r.totalFacturado), id: "total" },
    { titulo: "Descuentos de ley concedidos", valor: formatoLempiras(r.descuentosLegales), id: "dl" },
    { titulo: "Deducible de renta (estimado)", valor: formatoLempiras(r.deducibleRenta), id: "deducible" },
    { titulo: "Documentos emitidos", valor: String(r.documentos), id: "docs" },
  ];

  return (
    <div>
      <div className="fila entre mb">
        <div>
          <h1 style={{ marginBottom: 2 }}>Resumen de {nombreMes(mes)}</h1>
          <span className="suave chico">
            {emisorActivo === "todos" ? "Todos los negocios" : nombreEmisor(emisorActivo)} · notas de crédito restan
          </span>
        </div>
        <div className="fila">
          <select aria-label="Mes" value={mes} onChange={(e) => setMes(e.target.value)} style={{ width: "auto" }}>
            {meses.map((m) => (
              <option key={m} value={m}>
                {nombreMes(m)}
              </option>
            ))}
          </select>
          <Link href="/app/documentos/nuevo" className="btn btn-primario">
            + Emitir documento
          </Link>
        </div>
      </div>

      <div className="grid grid-4" data-testid="kpis">
        {tarjetas.map((t) => (
          <div key={t.id} className="tarjeta">
            <div className="suave chico">{t.titulo}</div>
            <div style={{ fontSize: 22, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{t.valor}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-2 mt">
        <section className="tarjeta" aria-labelledby="alertas-t">
          <h2 id="alertas-t" style={{ fontSize: 18 }}>
            Alertas de talonarios
          </h2>
          {alertas.length === 0 ? (
            <p className="suave">Todos los talonarios tienen rango y fecha suficientes.</p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10 }}>
              {alertas.map(({ talonario: t, estado }) => {
                const tipo = reglas.tiposDocumento.find((x) => x.codigo === t.tipoDocumento);
                return (
                  <li key={t.id} className={`aviso ${estado.nivel === "bloqueado" ? "aviso-error" : "aviso-ambar"}`}>
                    <strong>
                      {nombreEmisor(t.emisorId)} · {tipo?.nombre} {t.establecimiento}-{t.puntoEmision}
                    </strong>
                    <div>{estado.mensajes.join(" ")}</div>
                  </li>
                );
              })}
            </ul>
          )}
          <Link href="/app/talonarios" className="chico">
            Ver talonarios →
          </Link>
        </section>

        <section className="tarjeta">
          <h2 style={{ fontSize: 18 }}>Últimos documentos</h2>
          <div className="tabla-envoltura">
            <table className="tabla">
              <tbody>
                {docs.slice(0, 6).map((d) => {
                  const tipo = reglasPorVersion(d.reglasVersion).tiposDocumento.find((x) => x.codigo === d.tipoDocumento);
                  return (
                    <tr key={d.id}>
                      <td>
                        <Link href={`/app/documentos/ver?id=${d.id}`} style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                          {d.numero}
                        </Link>
                        <div className="suave chico">
                          {tipo?.nombre} · {fechaCorta(d.fechaEmision)}
                        </div>
                      </td>
                      <td className="chico">{d.cliente.nombre}</td>
                      <td className="num">{formatoLempiras(d.totales.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Link href="/app/documentos" className="chico">
            Ver todos →
          </Link>
        </section>
      </div>
    </div>
  );
}
