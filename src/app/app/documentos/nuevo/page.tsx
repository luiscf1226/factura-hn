"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useDatos } from "../../datos-contexto";
import { reglasVigentes, reglasPorVersion } from "@/fiscal/reglas";
import { calcularTotales } from "@/fiscal/calculo";
import { ErrorEmision, hayExoneradas, prepararEmision, type BorradorDocumento } from "@/fiscal/emision";
import { estadoTalonario } from "@/fiscal/talonario";
import { formatoLempiras } from "@/fiscal/dinero";
import { totalEnLetras } from "@/fiscal/letras";
import { ahoraHN, fechaCorta } from "@/dominio/fechas";
import { nuevoId } from "@/datos/repositorio";
import type { LineaBorrador } from "@/dominio/tipos";
import { PLANTILLAS } from "@/plantillas/giros";
import { estaVigente, etiquetaCalculo, resolverAplicable } from "@/descuentos/motor";
import type { Beneficiario } from "@/descuentos/tipos";

export default function Pagina() {
  return (
    <Suspense fallback={<p className="suave">Cargando…</p>}>
      <NuevoDocumento />
    </Suspense>
  );
}

const lineaVacia = (impuesto: string): LineaBorrador => ({ descripcion: "", cantidad: 1, precio: 0, descuento: 0, impuesto, cargos: [] });

function NuevoDocumento() {
  const params = useSearchParams();
  const router = useRouter();
  const { emisores, talonarios, clientes, documentos, emisorActivo, repo, recargar, catalogo } = useDatos();
  const ahora = ahoraHN();
  const reglas = reglasVigentes(ahora);
  const original = documentos.find((d) => d.id === params.get("ref"));

  const [emisorId, setEmisorId] = useState(
    original?.emisorId ?? (emisorActivo !== "todos" ? emisorActivo : emisores[0]?.id ?? ""),
  );
  const [tipo, setTipo] = useState(params.get("tipo") ?? "01");
  const emitibles = reglas.tiposDocumento.filter((t) => t.emitible);
  const tipoRegla = emitibles.find((t) => t.codigo === tipo) ?? emitibles[0];
  const talonariosDisp = talonarios.filter((t) => t.emisorId === emisorId && t.tipoDocumento === tipoRegla.codigo);
  const [talonarioElegido, setTalonarioId] = useState("");
  const talonarioId = talonariosDisp.some((t) => t.id === talonarioElegido) ? talonarioElegido : talonariosDisp[0]?.id ?? "";
  const talonario = talonarios.find((t) => t.id === talonarioId);
  const emisor = emisores.find((e) => e.id === emisorId);
  const plantilla = emisor ? PLANTILLAS[emisor.giro] : undefined;

  const [consumidorFinal, setConsumidorFinal] = useState(original ? original.consumidorFinal : true);
  const [cliente, setCliente] = useState<BorradorDocumento["cliente"]>(original ? { ...original.cliente } : { nombre: "" });
  const [lineas, setLineas] = useState<LineaBorrador[]>(
    original ? original.lineas.map((l) => ({ ...l })) : [lineaVacia(reglas.impuestos[0].codigo)],
  );
  const [exoneracion, setExoneracion] = useState<Record<string, string>>(original?.exoneracion ?? {});
  const [exoTipoElegido, setExoTipoElegido] = useState<string | undefined>();
  const [refId, setRefId] = useState(original?.id ?? "");
  const [motivo, setMotivo] = useState("");
  const [camposGiro, setCamposGiro] = useState<Record<string, string>>({});
  const [condicionPago, setCondicionPago] = useState<"Contado" | "Crédito">("Contado");
  const [observaciones, setObservaciones] = useState("");
  const [errores, setErrores] = useState<string[]>([]);
  const [dlCodigo, setDlCodigo] = useState("");
  const [beneficiario, setBeneficiario] = useState<Beneficiario>({ nombre: "", tipoDocumento: "", numeroDocumento: "" });
  const [enviando, setEnviando] = useState(false);

  const documentosReferenciables = documentos.filter(
    (d) => d.emisorId === emisorId && d.estado === "emitido" && (tipoRegla.referenciaTipos ?? []).includes(d.tipoDocumento),
  );
  const docRef = documentos.find((d) => d.id === refId);

  const descuentosVigentes = catalogo.tipos
    .filter((t) => estaVigente(t, ahora))
    .sort((a, b) => Number(b.giros?.includes(emisor?.giro ?? "") ?? false) - Number(a.giros?.includes(emisor?.giro ?? "") ?? false));
  const dlTipo = descuentosVigentes.find((t) => t.codigo === dlCodigo);
  const dlAplicable = dlTipo && tipoRegla.clave !== "NOTA_CREDITO" ? resolverAplicable(dlTipo, ahora) : undefined;

  const totales = useMemo(() => {
    try {
      return calcularTotales(lineas, reglas, { descuentoLegal: dlAplicable });
    } catch {
      return null;
    }
  }, [lineas, reglas, dlAplicable]);

  const exoneradas = hayExoneradas(lineas, reglas);
  const exoTipo =
    reglas.exoneracion.campos.find((c) => exoneracion[c.clave]?.trim())?.clave ?? exoTipoElegido ?? reglas.exoneracion.campos[0].clave;
  function cambiarExoTipo(clave: string) {
    setExoTipoElegido(clave);
    setExoneracion({ [clave]: "" });
  }
  const estadoTal = talonario ? estadoTalonario(talonario, ahora) : null;

  function elegirReferencia(id: string) {
    setRefId(id);
    const d = documentos.find((x) => x.id === id);
    if (d) {
      setConsumidorFinal(d.consumidorFinal);
      setCliente({ ...d.cliente });
      if (d.exoneracion) setExoneracion(d.exoneracion);
    }
  }

  function elegirCliente(id: string) {
    const c = clientes.find((x) => x.id === id);
    if (!c) return setCliente({ nombre: "" });
    setCliente({ nombre: c.nombre, rtn: c.rtn, direccion: c.direccion, correo: c.correo, clienteId: c.id });
    if (c.exoneracion) setExoneracion((e) => ({ ...c.exoneracion, ...e }));
  }

  function cambiarLinea(i: number, cambio: Partial<LineaBorrador>) {
    setLineas((ls) => ls.map((l, j) => (j === i ? { ...l, ...cambio } : l)));
  }

  function elegirProducto(i: number, productoId: string) {
    const p = emisor?.productos.find((x) => x.id === productoId);
    if (!p) return;
    cambiarLinea(i, { codigo: p.codigo, descripcion: p.descripcion, precio: p.precio, impuesto: p.impuesto, cargos: p.cargos ?? [] });
  }

  async function emitir() {
    if (!emisor || !talonario) return;
    setErrores([]);
    setEnviando(true);
    const borrador: BorradorDocumento = {
      talonarioId: talonario.id,
      consumidorFinal,
      cliente,
      lineas,
      exoneracion: exoneradas ? exoneracion : undefined,
      referencia: tipoRegla.requiereReferencia
        ? {
            documentoId: docRef?.id,
            numero: docRef?.numero ?? "",
            cai: docRef?.cai ?? "",
            fecha: docRef?.fechaEmision.slice(0, 10) ?? "",
            motivo,
          }
        : undefined,
      camposGiro,
      condicionPago,
      observaciones: observaciones || undefined,
      descuentoLegal: dlTipo && dlAplicable ? { catalogoId: catalogo.id, tipo: dlTipo, beneficiario } : undefined,
    };
    try {
      const fresco = await repo.talonarios.obtener(talonario.id);
      const r = prepararEmision(borrador, {
        emisor,
        talonario: fresco ?? talonario,
        reglas,
        fechaEmision: ahoraHN(),
        id: nuevoId("doc-"),
        original: docRef,
      });
      await repo.emitir(r.documento, r.talonario);
      await recargar();
      router.push(`/app/documentos/ver?id=${r.documento.id}&nuevo=1`);
    } catch (e) {
      setErrores(e instanceof ErrorEmision ? e.errores : [(e as Error).message]);
      setEnviando(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  if (emisores.length === 0) {
    return (
      <div className="aviso aviso-info">
        Primero registre un negocio o <Link href="/app">cargue la demo</Link>.
      </div>
    );
  }

  return (
    <div>
      <div className="fila entre mb">
        <h1 style={{ margin: 0 }}>Emitir {tipoRegla.nombre.toLowerCase()}</h1>
        <span className="etiqueta" title="Versión de reglas fiscales con que se emitirá">
          Reglas {reglas.version}
        </span>
      </div>

      {errores.length > 0 && (
        <div className="aviso aviso-error mb" role="alert" data-testid="errores">
          <strong>No se pudo emitir:</strong>
          <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
            {errores.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <section className="tarjeta mb">
        <div className="grid grid-3">
          <label className="campo">
            Negocio
            <select value={emisorId} onChange={(e) => setEmisorId(e.target.value)} name="emisor">
              {emisores.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombreComercial}
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            Tipo de documento
            <select value={tipoRegla.codigo} onChange={(e) => setTipo(e.target.value)} name="tipo">
              {emitibles.map((t) => (
                <option key={t.codigo} value={t.codigo}>
                  {t.codigo} · {t.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            Talonario (CAI)
            <select value={talonarioId} onChange={(e) => setTalonarioId(e.target.value)} name="talonario">
              {talonariosDisp.length === 0 && <option value="">Sin talonario para este tipo</option>}
              {talonariosDisp.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.establecimiento}-{t.puntoEmision} · CAI …{t.cai.slice(-9)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {tipoRegla.nota && <p className="aviso aviso-ambar mt chico">{tipoRegla.nota}</p>}
        {talonariosDisp.length === 0 && (
          <p className="aviso aviso-ambar mt">
            Este negocio no tiene un talonario de {tipoRegla.nombre.toLowerCase()}. <Link href="/app/talonarios">Registrar talonario</Link>
          </p>
        )}
        {estadoTal && estadoTal.nivel !== "ok" && (
          <p className={`aviso mt ${estadoTal.nivel === "bloqueado" ? "aviso-error" : "aviso-ambar"}`}>{estadoTal.mensajes.join(" ")}</p>
        )}
      </section>

      {tipoRegla.requiereReferencia && (
        <section className="tarjeta mb">
          <h2 style={{ fontSize: 17 }}>Documento que modifica</h2>
          <div className="grid grid-2">
            <label className="campo">
              Documento original
              <select value={refId} onChange={(e) => elegirReferencia(e.target.value)} name="referencia">
                <option value="">Seleccione…</option>
                {documentosReferenciables.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.numero} · {d.cliente.nombre} · {formatoLempiras(d.totales.total)}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              Motivo de la emisión
              <input value={motivo} onChange={(e) => setMotivo(e.target.value)} name="motivo" placeholder="Devolución, descuento posterior, error en precio…" />
            </label>
          </div>
          {docRef && (
            <p className="suave chico mt">
              CAI {docRef.cai} · emitido el {fechaCorta(docRef.fechaEmision)} · total {formatoLempiras(docRef.totales.total)}
            </p>
          )}
        </section>
      )}

      <section className="tarjeta mb">
        <h2 style={{ fontSize: 17 }}>Cliente</h2>
        <label className="fila mb" style={{ fontWeight: 600 }}>
          <input
            type="checkbox"
            style={{ width: "auto" }}
            checked={consumidorFinal}
            onChange={(e) => setConsumidorFinal(e.target.checked)}
            name="consumidorFinal"
          />
          Consumidor final (sin RTN)
        </label>
        {consumidorFinal ? (
          totales && totales.total > reglas.consumidorFinal.umbralIdentificacion ? (
            <div className="grid grid-2">
              <p className="aviso aviso-info chico" style={{ gridColumn: "1 / -1", margin: 0 }}>
                Total mayor de {formatoLempiras(reglas.consumidorFinal.umbralIdentificacion)}: se requiere nombre y documento de identidad.
              </p>
              <label className="campo">
                Nombre completo
                <input value={cliente.nombre} onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })} name="clienteNombre" />
              </label>
              <label className="campo">
                Tipo y número de identificación
                <input
                  value={cliente.identidad ?? ""}
                  onChange={(e) => setCliente({ ...cliente, identidad: e.target.value })}
                  name="clienteIdentidad"
                  placeholder="DNI 0801-1990-12345"
                />
              </label>
            </div>
          ) : (
            <p className="suave chico">Se imprimirá «{reglas.consumidorFinal.nombre}».</p>
          )
        ) : (
          <div className="grid grid-3">
            <label className="campo">
              Cliente guardado
              <select value={cliente.clienteId ?? ""} onChange={(e) => elegirCliente(e.target.value)} name="clienteGuardado">
                <option value="">— Escribir datos —</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              Nombre o razón social
              <input value={cliente.nombre} onChange={(e) => setCliente({ ...cliente, nombre: e.target.value, clienteId: undefined })} name="clienteNombre" />
            </label>
            <label className="campo">
              RTN (14 dígitos)
              <input
                value={cliente.rtn ?? ""}
                inputMode="numeric"
                onChange={(e) => setCliente({ ...cliente, rtn: e.target.value })}
                name="clienteRtn"
                placeholder="08019012345678"
              />
            </label>
            <label className="campo" style={{ gridColumn: "1 / -1" }}>
              Dirección
              <input value={cliente.direccion ?? ""} onChange={(e) => setCliente({ ...cliente, direccion: e.target.value })} name="clienteDireccion" />
            </label>
          </div>
        )}
      </section>

      {plantilla && plantilla.camposExtra.length > 0 && (
        <section className="tarjeta mb">
          <h2 style={{ fontSize: 17 }}>
            {plantilla.icono} Datos de {plantilla.nombre.toLowerCase()}
          </h2>
          <div className="grid grid-4">
            {plantilla.camposExtra.map((c) => (
              <label key={c.clave} className="campo">
                {c.etiqueta}
                <input
                  type={c.tipo === "fecha" ? "date" : c.tipo === "numero" ? "number" : "text"}
                  value={camposGiro[c.clave] ?? ""}
                  placeholder={c.placeholder}
                  name={`giro-${c.clave}`}
                  onChange={(e) => setCamposGiro({ ...camposGiro, [c.clave]: e.target.value })}
                />
              </label>
            ))}
          </div>
        </section>
      )}

      <section className="tarjeta mb">
        <h2 style={{ fontSize: 17 }}>Detalle</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {lineas.map((l, i) => {
            const calc = totales?.lineas[i];
            return (
              <div key={i} className="linea" data-testid={`linea-${i}`} style={{ border: "1px solid var(--borde)", borderRadius: 8, padding: 12 }}>
                <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
                  <label className="campo" style={{ gridColumn: "span 2" }}>
                    Producto o servicio
                    <select value="" onChange={(e) => elegirProducto(i, e.target.value)} name={`producto-${i}`}>
                      <option value="">Elegir del catálogo…</option>
                      {emisor?.productos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.descripcion} · L {p.precio.toFixed(2)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="campo" style={{ gridColumn: "span 2" }}>
                    Descripción
                    <input value={l.descripcion} onChange={(e) => cambiarLinea(i, { descripcion: e.target.value })} name={`descripcion-${i}`} />
                  </label>
                  <label className="campo">
                    Cantidad
                    <input type="number" min="0" step="any" value={l.cantidad} onChange={(e) => cambiarLinea(i, { cantidad: e.target.value })} name={`cantidad-${i}`} />
                  </label>
                  <label className="campo">
                    Precio unitario (L)
                    <input type="number" min="0" step="0.01" value={l.precio} onChange={(e) => cambiarLinea(i, { precio: e.target.value })} name={`precio-${i}`} />
                  </label>
                  <label className="campo">
                    Descuento (L)
                    <input type="number" min="0" step="0.01" value={l.descuento ?? 0} onChange={(e) => cambiarLinea(i, { descuento: e.target.value })} name={`descuento-${i}`} />
                  </label>
                  <label className="campo">
                    Impuesto
                    <select value={l.impuesto} onChange={(e) => cambiarLinea(i, { impuesto: e.target.value })} name={`impuesto-${i}`}>
                      {reglas.impuestos.map((imp) => (
                        <option key={imp.codigo} value={imp.codigo}>
                          {imp.nombre}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="fila entre mt chico">
                  <div className="fila">
                    {dlTipo && (
                      <label className="fila" style={{ gap: 4 }}>
                        <input
                          type="checkbox"
                          style={{ width: "auto" }}
                          checked={l.aplicaDescuentoLegal !== false}
                          onChange={(e) => cambiarLinea(i, { aplicaDescuentoLegal: e.target.checked })}
                        />
                        Descuento de ley
                      </label>
                    )}
                    {reglas.cargosAdicionales.map((c) => (
                      <label key={c.codigo} className="fila" style={{ gap: 4 }} title={c.descripcion}>
                        <input
                          type="checkbox"
                          style={{ width: "auto" }}
                          checked={(l.cargos ?? []).includes(c.codigo)}
                          onChange={(e) =>
                            cambiarLinea(i, {
                              cargos: e.target.checked ? [...(l.cargos ?? []), c.codigo] : (l.cargos ?? []).filter((x) => x !== c.codigo),
                            })
                          }
                        />
                        {c.nombre}
                      </label>
                    ))}
                  </div>
                  <div className="fila">
                    <strong>{calc ? formatoLempiras(calc.total) : "—"}</strong>
                    {lineas.length > 1 && (
                      <button className="btn btn-peligro btn-chico" onClick={() => setLineas(lineas.filter((_, j) => j !== i))}>
                        Quitar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <button className="btn btn-secundario mt" onClick={() => setLineas([...lineas, lineaVacia(reglas.impuestos[0].codigo)])}>
          + Agregar línea
        </button>
      </section>

      {tipoRegla.clave !== "NOTA_CREDITO" && (
        <section className="tarjeta mb" data-testid="descuento-ley">
          <h2 style={{ fontSize: 17 }}>Descuento de ley (adulto mayor, discapacidad…)</h2>
          <div className="grid grid-3">
            <label className="campo" style={{ gridColumn: "span 2" }}>
              Tipo de descuento (catálogo {catalogo.id})
              <select
                value={dlCodigo}
                name="descuentoLegal"
                onChange={(e) => {
                  setDlCodigo(e.target.value);
                  const t = catalogo.tipos.find((x) => x.codigo === e.target.value);
                  setBeneficiario((b) => ({ ...b, tipoDocumento: t?.documentosRespaldo[0] ?? "" }));
                }}
              >
                <option value="">Sin descuento de ley</option>
                {descuentosVigentes.map((t) => (
                  <option key={t.codigo} value={t.codigo}>
                    {t.nombre} · {etiquetaCalculo(t)}
                    {t.estado !== "verificado" ? " (verificar)" : ""}
                  </option>
                ))}
              </select>
            </label>
            {dlTipo && (
              <>
                <div className="chico suave" style={{ alignSelf: "end" }}>
                  {dlAplicable?.porcentajeBp !== undefined ? `Hoy aplica ${dlAplicable.porcentajeBp / 100} %` : etiquetaCalculo(dlTipo)} sobre{" "}
                  {dlTipo.aplicaA === "base" ? "la base" : "el ISV"}
                  {dlTipo.topeCentavos ? `, tope ${formatoLempiras(dlTipo.topeCentavos)}` : ""}. {dlTipo.baseLegal}.
                </div>
                <label className="campo">
                  Nombre del beneficiario
                  <input value={beneficiario.nombre} name="beneficiarioNombre" onChange={(e) => setBeneficiario({ ...beneficiario, nombre: e.target.value })} />
                </label>
                <label className="campo">
                  Documento de respaldo
                  <select value={beneficiario.tipoDocumento} name="beneficiarioTipoDoc" onChange={(e) => setBeneficiario({ ...beneficiario, tipoDocumento: e.target.value })}>
                    {dlTipo.documentosRespaldo.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </label>
                <label className="campo">
                  Número del documento
                  <input
                    value={beneficiario.numeroDocumento}
                    name="beneficiarioNumero"
                    onChange={(e) => setBeneficiario({ ...beneficiario, numeroDocumento: e.target.value })}
                  />
                </label>
                {dlTipo.respaldoAdicional && <p className="aviso aviso-info chico" style={{ gridColumn: "1 / -1", margin: 0 }}>Pida también: {dlTipo.respaldoAdicional}.</p>}
              </>
            )}
          </div>
          {dlTipo && <p className="suave chico mt">Desmarque en cada línea los productos a los que no aplica el descuento.</p>}
        </section>
      )}

      {exoneradas && (
        <section className="tarjeta mb" data-testid="exoneracion">
          <h2 style={{ fontSize: 17 }}>Datos de exoneración</h2>
          <p className="suave chico">Hay líneas exoneradas: el cliente debe tener RTN y se debe indicar el documento que respalda la exoneración.</p>
          <div className="grid grid-3">
            <label className="campo">
              Tipo de documento de exoneración
              <select value={exoTipo} name="exoTipo" onChange={(e) => cambiarExoTipo(e.target.value)}>
                {reglas.exoneracion.campos.map((c) => (
                  <option key={c.clave} value={c.clave}>
                    {c.etiqueta}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo" style={{ gridColumn: "span 2" }}>
              Número
              <input
                value={exoneracion[exoTipo] ?? ""}
                name="exoNumero"
                placeholder="Tal como aparece en el documento"
                onChange={(e) => setExoneracion({ [exoTipo]: e.target.value })}
              />
            </label>
          </div>
          <p className="suave chico">{reglas.exoneracion.campos.find((c) => c.clave === exoTipo)?.ayuda}</p>
        </section>
      )}

      <section className="tarjeta mb">
        <div className="grid grid-2">
          <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
            <label className="campo">
              Condición de pago
              <select value={condicionPago} onChange={(e) => setCondicionPago(e.target.value as "Contado" | "Crédito")}>
                <option>Contado</option>
                <option>Crédito</option>
              </select>
            </label>
            <label className="campo">
              Observaciones
              <textarea rows={3} value={observaciones} onChange={(e) => setObservaciones(e.target.value)} name="observaciones" />
            </label>
          </div>
          <Resumen totales={totales} reglasVersion={reglas.version} />
        </div>
      </section>

      <div className="fila" style={{ justifyContent: "flex-end" }}>
        <Link href="/app/documentos" className="btn btn-secundario">
          Cancelar
        </Link>
        <button
          className="btn btn-primario"
          onClick={emitir}
          disabled={enviando || !talonario || estadoTal?.nivel === "bloqueado"}
          data-testid="emitir"
        >
          {enviando ? "Emitiendo…" : `Emitir ${tipoRegla.nombre.toLowerCase()}`}
        </button>
      </div>
    </div>
  );
}

function Resumen({ totales, reglasVersion }: { totales: ReturnType<typeof calcularTotales> | null; reglasVersion: string }) {
  const reglas = reglasPorVersion(reglasVersion);
  if (!totales) return <p className="aviso aviso-error">Revise las cantidades, precios y descuentos.</p>;
  const filas: [string, number][] = [
    ["Subtotal", totales.subtotal],
    ["Descuentos y rebajas", -totales.descuentos],
    ...(totales.descuentosLegales ? ([["Descuento de ley", -totales.descuentosLegales]] as [string, number][]) : []),
    ...reglas.impuestos.map((i) => [i.etiquetaBase, totales.bases[i.codigo] ?? 0] as [string, number]),
    ...reglas.impuestos.filter((i) => i.tasaBp > 0).map((i) => [i.etiquetaImpuesto ?? i.nombre, totales.impuestos[i.codigo] ?? 0] as [string, number]),
    ...reglas.cargosAdicionales.filter((c) => totales.cargos[c.codigo]).map((c) => [c.nombre, totales.cargos[c.codigo]] as [string, number]),
  ];
  return (
    <div>
      <table className="tabla" data-testid="resumen">
        <tbody>
          {filas.map(([k, v]) => (
            <tr key={k}>
              <td>{k}</td>
              <td className="num">{formatoLempiras(v)}</td>
            </tr>
          ))}
          <tr>
            <td style={{ fontWeight: 800, fontSize: 17 }}>Total</td>
            <td className="num" style={{ fontWeight: 800, fontSize: 17 }} data-testid="total">
              {formatoLempiras(totales.total)}
            </td>
          </tr>
        </tbody>
      </table>
      <p className="chico suave" style={{ marginTop: 6 }}>
        {totalEnLetras(totales.total, { singular: reglas.moneda.singular, plural: reglas.moneda.plural })}
      </p>
    </div>
  );
}
