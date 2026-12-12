"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDatos } from "../../datos-contexto";
import { reglasPorVersion } from "@/fiscal/reglas";
import { formatoLempiras, aCentavos } from "@/fiscal/dinero";
import { fechaCorta, fechaHora } from "@/dominio/fechas";
import { PLANTILLAS } from "@/plantillas/giros";
import type { DocumentoFiscal } from "@/dominio/tipos";
import s from "./impresion.module.css";

export default function Pagina() {
  return (
    <Suspense fallback={<p className="suave">Cargando…</p>}>
      <Ver />
    </Suspense>
  );
}

function Ver() {
  const params = useSearchParams();
  const { documentos } = useDatos();
  const doc = documentos.find((d) => d.id === params.get("id"));
  if (!doc) {
    return (
      <div className="contenedor" style={{ paddingTop: 30 }}>
        <p className="aviso aviso-error">Documento no encontrado en este navegador.</p>
        <Link href="/app/documentos">← Volver</Link>
      </div>
    );
  }
  const reglas = reglasPorVersion(doc.reglasVersion);
  const tipo = reglas.tiposDocumento.find((t) => t.codigo === doc.tipoDocumento);
  const notas = reglas.tiposDocumento.filter((t) => t.requiereReferencia && t.referenciaTipos?.includes(doc.tipoDocumento));
  return (
    <div className={s.fondo}>
      <div className={`${s.barra} no-imprimir`}>
        <Link href="/app/documentos" className="btn btn-secundario btn-chico">
          ← Documentos
        </Link>
        {params.get("nuevo") && (
          <span className="etiqueta etiqueta-ok" role="status">
            ✓ {tipo?.nombre} {doc.numero} emitida
          </span>
        )}
        <span style={{ flex: 1 }} />
        {notas.map((n) => (
          <Link key={n.codigo} href={`/app/documentos/nuevo?tipo=${n.codigo}&ref=${doc.id}`} className="btn btn-secundario btn-chico">
            Emitir {n.nombre.toLowerCase()}
          </Link>
        ))}
        <button className="btn btn-primario btn-chico" onClick={() => window.print()} data-testid="imprimir">
          🖨 Imprimir / Guardar PDF
        </button>
      </div>
      <Documento doc={doc} />
    </div>
  );
}

function Documento({ doc }: { doc: DocumentoFiscal }) {
  const reglas = reglasPorVersion(doc.reglasVersion);
  const tipo = reglas.tiposDocumento.find((t) => t.codigo === doc.tipoDocumento);
  const plantilla = PLANTILLAS[doc.emisor.giro];
  const camposGiro = plantilla.camposExtra.filter((c) => doc.camposGiro[c.clave]);
  const imprenta = doc.emisor.imprenta;
  const t = doc.totales;
  const etiquetaImp = (codigo: string) => {
    const i = reglas.impuestos.find((x) => x.codigo === codigo);
    return i?.tipo === "gravado" ? `G${i.tasaBp / 100}` : i?.tipo === "exento" ? "E" : i?.tipo === "cero" ? "C0" : "EX";
  };

  return (
    <article className={s.hoja} data-testid="documento">
      <div className={s.prototipo}>PROTOTIPO DE DEMOSTRACIÓN · SIN VALIDEZ FISCAL</div>
      <header className={s.encabezado}>
        <div>
          <div className={s.comercial}>{doc.emisor.nombreComercial}</div>
          <div className={s.razon}>{doc.emisor.razonSocial}</div>
          <div>
            <strong>RTN:</strong> {doc.emisor.rtn}
          </div>
          <div>
            <strong>Casa matriz:</strong> {doc.emisor.direccion}
          </div>
          {doc.establecimiento.direccion && doc.establecimiento.direccion !== doc.emisor.direccion && (
            <div>
              <strong>Establecimiento:</strong> {doc.establecimiento.direccion}
            </div>
          )}
          <div>
            Tel. {doc.emisor.telefono} · {doc.emisor.correo}
          </div>
          {doc.establecimiento.nombre && (
            <div className={s.suave}>
              Establecimiento {doc.establecimiento.codigo} – {doc.establecimiento.nombre} · Punto de emisión {doc.puntoEmision}
            </div>
          )}
        </div>
        <div className={s.caja}>
          <div className={s.titulo}>{tipo?.titulo ?? "DOCUMENTO"}</div>
          <div className={s.numero}>N° {doc.numero}</div>
          <div>
            <strong>Fecha de emisión:</strong> {fechaHora(doc.fechaEmision)}
          </div>
          <div className={s.cai}>
            <strong>CAI:</strong> {doc.cai}
          </div>
        </div>
      </header>

      <section className={s.bloque}>
        <div className={s.dosCol}>
          <div>
            <div>
              <strong>Cliente:</strong> {doc.cliente.nombre}
            </div>
            <div>
              <strong>RTN:</strong> {doc.cliente.rtn ?? (doc.cliente.identidad ? `— (ID: ${doc.cliente.identidad})` : "—")}
            </div>
            {doc.cliente.direccion && (
              <div>
                <strong>Dirección:</strong> {doc.cliente.direccion}
              </div>
            )}
          </div>
          <div>
            <div>
              <strong>Condición de pago:</strong> {doc.condicionPago}
            </div>
            {camposGiro.map((c) => (
              <div key={c.clave}>
                <strong>{c.etiqueta}:</strong> {c.tipo === "fecha" ? fechaCorta(doc.camposGiro[c.clave]) : doc.camposGiro[c.clave]}
              </div>
            ))}
          </div>
        </div>
      </section>

      {doc.referencia && (
        <section className={`${s.bloque} ${s.referencia}`}>
          <div>
            <strong>Documento que modifica:</strong> {doc.referencia.numero}
            {doc.referencia.fecha && <> · Fecha: {fechaCorta(doc.referencia.fecha)}</>}
          </div>
          {doc.referencia.cai && (
            <div>
              <strong>CAI del documento original:</strong> {doc.referencia.cai}
            </div>
          )}
          <div>
            <strong>Motivo:</strong> {doc.referencia.motivo}
          </div>
        </section>
      )}

      <table className={s.tabla}>
        <thead>
          <tr>
            <th>Cant.</th>
            <th>Descripción</th>
            <th className={s.der}>Precio unit.</th>
            <th className={s.der}>Desc. y rebajas</th>
            <th className={s.der}>Importe</th>
            <th className={s.centro}>Trat.</th>
          </tr>
        </thead>
        <tbody>
          {doc.lineas.map((l, i) => (
            <tr key={i}>
              <td>{String(l.cantidad)}</td>
              <td>
                {l.descripcion}
                {(l.cargos ?? []).length > 0 && <span className={s.suave}> (+ {l.cargos!.map((c) => reglas.cargosAdicionales.find((x) => x.codigo === c)?.nombre).join(", ")})</span>}
              </td>
              <td className={s.der}>{formatoLempiras(aCentavos(l.precio))}</td>
              <td className={s.der}>{formatoLempiras((t.lineas[i]?.descuento ?? 0) + (doc.descuentoLegal?.aplicado.aplicaA === "isv" ? 0 : (t.lineas[i]?.descuentoLegal ?? 0)))}</td>
              <td className={s.der}>{formatoLempiras(t.lineas[i]?.base ?? 0)}</td>
              <td className={s.centro}>{etiquetaImp(l.impuesto)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className={s.pie}>
        <div className={s.izq}>
          <div className={s.exo}>
            {reglas.exoneracion.campos.map((c) => (
              <div key={c.clave}>
                N° {c.etiqueta}: <span className={s.linea}>{doc.exoneracion?.[c.clave] || " "}</span>
              </div>
            ))}
          </div>
          <div className={s.letras}>
            <strong>Total en letras:</strong> {doc.totalEnLetras}
          </div>
          {doc.observaciones && (
            <div>
              <strong>Observaciones:</strong> {doc.observaciones}
            </div>
          )}
          <div className={s.suave}>Trat.: G15/G18 gravado 15 %/18 %, E exento, EX exonerado, C0 alícuota cero.</div>
        </div>
        <table className={s.totales}>
          <tbody>
            <tr>
              <td>Subtotal</td>
              <td>{formatoLempiras(t.subtotal)}</td>
            </tr>
            <tr>
              <td>Descuentos y rebajas otorgados</td>
              <td>{formatoLempiras(t.descuentos + (t.descuentosLegales ?? 0))}</td>
            </tr>
            {doc.descuentoLegal && (
              <tr className={s.detalle}>
                <td>
                  · de ley: {doc.descuentoLegal.tipo.nombre}
                  {doc.descuentoLegal.aplicado.porcentajeBp !== undefined && ` ${doc.descuentoLegal.aplicado.porcentajeBp / 100} %`}
                  {doc.descuentoLegal.aplicado.aplicaA === "isv" && " (sobre ISV)"}
                </td>
                <td>{formatoLempiras(doc.descuentoLegal.monto)}</td>
              </tr>
            )}
            {reglas.impuestos.map((i) => (
              <tr key={i.codigo}>
                <td>{i.etiquetaBase}</td>
                <td>{formatoLempiras(t.bases[i.codigo] ?? 0)}</td>
              </tr>
            ))}
            {reglas.impuestos
              .filter((i) => i.tasaBp > 0)
              .map((i) => (
                <tr key={`i-${i.codigo}`}>
                  <td>{i.etiquetaImpuesto}</td>
                  <td>{formatoLempiras(t.impuestos[i.codigo] ?? 0)}</td>
                </tr>
              ))}
            {reglas.cargosAdicionales
              .filter((c) => t.cargos[c.codigo])
              .map((c) => (
                <tr key={c.codigo}>
                  <td>{c.nombre}</td>
                  <td>{formatoLempiras(t.cargos[c.codigo])}</td>
                </tr>
              ))}
            <tr className={s.total}>
              <td>TOTAL A PAGAR</td>
              <td data-testid="total-impreso">{formatoLempiras(t.total)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {tipo?.espacioFirmaRecibe && (
        <section className={s.firma}>
          <div>
            <span className={s.lineaFirma} />
            Nombre y apellidos de quien recibe
          </div>
          <div>
            <span className={s.lineaFirma} />
            N° de identidad
          </div>
          <div>
            <span className={s.lineaFirma} />
            Firma
          </div>
        </section>
      )}

      <footer className={s.fiscal}>
        <div className={s.datosFiscales}>
          <div>
            <strong>Rango autorizado:</strong> del {doc.rangoAutorizadoInicial} al {doc.rangoAutorizadoFinal}
          </div>
          <div>
            <strong>Fecha límite de emisión:</strong> {fechaCorta(doc.fechaLimiteEmision)}
          </div>
          <div>
            <strong>CAI:</strong> {doc.cai}
          </div>
          {imprenta?.nombre && (
            <div className={s.suave}>
              Imprenta: {imprenta.nombre} · RTN {imprenta.rtn} · Certificado N° {imprenta.certificado}
            </div>
          )}
        </div>
        <div className={s.leyendas}>
          {reglas.electronica &&
            reglas.electronica.campos.map((c) => (
              <div key={c.clave} className={s.suave}>
                {c.etiqueta}: {(doc.electronico as Record<string, string> | undefined)?.[c.clave] ?? "—"}
              </div>
            ))}
          {reglas.leyendasGenerales.map((l) => (
            <div key={l}>{l}</div>
          ))}
          {reglas.leyendaCopias && <div className={s.copias}>{reglas.leyendaCopias}</div>}
          {reglas.leyendasOpcionales
            .filter((l) => l.imprimirPorDefecto)
            .map((l) => (
              <div key={l.texto} className={s.eslogan}>
                {l.texto}
              </div>
            ))}
          {plantilla.notaPie && <div className={s.suave}>{plantilla.notaPie}</div>}
          <div className={s.version}>Reglas fiscales: {doc.reglasVersion}</div>
        </div>
      </footer>
    </article>
  );
}
