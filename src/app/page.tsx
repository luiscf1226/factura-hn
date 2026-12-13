import Link from "next/link";
import { BotonProbarDemo } from "@/componentes/boton-demo";
import { LISTA_GIROS } from "@/plantillas/giros";
import s from "./landing.module.css";

const WHATSAPP = "https://wa.me/50495341606?text=" + encodeURIComponent("Hola, me interesa FacturaHN para mi negocio.");

const problemas = [
  { t: "Talonarios que se vencen sin avisar", d: "Se pasa la fecha límite del CAI o se acaba el rango y uno se da cuenta cuando ya facturó mal." },
  { t: "Cálculos a mano", d: "ISV 15 %, 18 % en la cerveza, productos exentos, clientes exonerados… y el total en letras escrito a pulso." },
  { t: "Facturas que el contador devuelve", d: "Falta el RTN, el rango autorizado o los datos de la orden de compra exenta, y toca anular y repetir." },
];

const beneficios = [
  { i: "🔢", t: "Correlativo automático", d: "Numeración 000-001-01-00000001 por establecimiento y punto de emisión. No deja emitir fuera del rango ni después de la fecha límite." },
  { i: "⏰", t: "Alertas del talonario", d: "Le avisa cuando quedan pocos números o se acerca la fecha límite, para pedir el nuevo CAI a tiempo." },
  { i: "🧮", t: "ISV bien calculado", d: "15 %, 18 %, exento y exonerado por línea, con descuentos y desglose listo para la declaración." },
  { i: "🧾", t: "Notas de crédito y débito", d: "Ligadas a la factura original con su CAI, número, fecha y motivo." },
  { i: "🖨️", t: "PDF tamaño carta", d: "Con CAI, rango autorizado, fecha límite, total en letras y «Original: cliente / Copia: emisor»." },
  { i: "📊", t: "Resumen del mes", d: "Ventas, ISV 15 %, ISV 18 %, exento y exonerado de un vistazo para su contador." },
];

const precios = [
  { n: "Emprendedor", p: "L 349", d: "1 negocio · 1 punto de emisión · facturas ilimitadas", destacado: false },
  { n: "Negocio", p: "L 799", d: "Hasta 3 establecimientos · notas de crédito/débito · reportes", destacado: true },
  { n: "Cadena", p: "L 1,899", d: "Varios negocios y sucursales · soporte prioritario", destacado: false },
];

export default function Landing() {
  return (
    <div className={s.pagina}>
      <header className={s.nav}>
        <div className={`contenedor ${s.navInt}`}>
          <span className={s.logo}>
            <span className={s.marca}>F</span> FacturaHN
          </span>
          <nav className={s.links}>
            <a href="#beneficios">Beneficios</a>
            <a href="#giros">Giros</a>
            <a href="#sar">SAR</a>
            <a href="#precios">Precios</a>
          </nav>
          <Link href="/app" className="btn btn-secundario btn-chico">
            Entrar
          </Link>
        </div>
      </header>

      <section className={s.hero}>
        <div className="contenedor">
          <span className={s.pastilla}>Hecho para negocios hondureños</span>
          <h1 className={s.h1}>Facture en minutos, sin pleitos con el talonario ni con el SAR.</h1>
          <p className={s.sub}>
            FacturaHN le lleva el CAI, el rango autorizado, la fecha límite y el ISV. Usted sólo elige el producto y le da «Emitir». Para hoteles,
            restaurantes, tiendas y servicios profesionales.
          </p>
          <div className="fila">
            <BotonProbarDemo className={`btn btn-primario ${s.ctaGrande}`} texto="Probar demo gratis" />
            <a href={WHATSAPP} className={`btn btn-verde ${s.ctaGrande}`} target="_blank" rel="noopener noreferrer">
              Escribir por WhatsApp
            </a>
          </div>
          <p className={s.notaHero}>La demo carga un hotel y un restaurante de ejemplo en su navegador. No pide cuenta ni tarjeta.</p>
        </div>
      </section>

      <section className={`contenedor ${s.seccion}`}>
        <h2 className={s.h2}>¿Le suena conocido?</h2>
        <div className="grid grid-3">
          {problemas.map((p) => (
            <div key={p.t} className={`tarjeta ${s.problema}`}>
              <h3>{p.t}</h3>
              <p className="suave">{p.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="beneficios" className={`contenedor ${s.seccion}`}>
        <h2 className={s.h2}>Lo que FacturaHN hace por usted</h2>
        <div className="grid grid-3">
          {beneficios.map((b) => (
            <div key={b.t} className="tarjeta">
              <div className={s.icono}>{b.i}</div>
              <h3>{b.t}</h3>
              <p className="suave">{b.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="giros" className={s.banda}>
        <div className={`contenedor ${s.seccion}`}>
          <h2 className={s.h2}>Listo para su giro</h2>
          <p className="suave">Cada giro trae productos, campos y textos típicos para que empiece a facturar el mismo día.</p>
          <div className="grid grid-4">
            {LISTA_GIROS.map((g) => (
              <div key={g.clave} className="tarjeta">
                <div className={s.icono}>{g.icono}</div>
                <h3>{g.nombre}</h3>
                <p className="suave chico">{g.descripcion}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="sar" className={`contenedor ${s.seccion}`}>
        <h2 className={s.h2}>Pensado para el régimen de facturación del SAR</h2>
        <div className="grid grid-2">
          <ul className={s.lista}>
            <li>Numeración de 16 dígitos: establecimiento, punto de emisión, tipo de documento y correlativo.</li>
            <li>CAI, rango autorizado y fecha límite de emisión impresos en cada documento.</li>
            <li>Bloqueo automático fuera de rango o después de la fecha límite.</li>
            <li>ISV 15 % y 18 %, importes exentos y exonerados, con los datos de la orden de compra exenta y la constancia de exonerado.</li>
            <li>Consumidor final, y nombre e identidad cuando la venta pasa de L 10,000.</li>
            <li>Notas de crédito (06) y débito (07) ligadas al documento original.</li>
            <li>Descuentos de ley (tercera y cuarta edad, discapacidad) configurables, con datos del beneficiario y reporte de lo deducible de renta.</li>
            <li>Reglas fiscales versionadas: cuando cambie la norma (por ejemplo, la facturación electrónica del Acuerdo 739-2026), se agrega una versión nueva sin rehacer el sistema.</li>
          </ul>
          <div style={{ display: "grid", gap: 12, alignSelf: "start" }}>
          <div className="aviso aviso-info">
            <strong>¿Por qué importa?</strong> Facturar sin los requisitos tiene multas de <strong>L 1,491.72 a L 149,172</strong> según los
            ingresos del negocio (con ingresos de más de L 100 millones la multa sube aún más), y la reincidencia puede llevar al cierre del establecimiento (Código Tributario, arts. 160 y 161; montos calculados
            con el salario mínimo promedio 2026 de L 14,917.20).
            <div className="chico" style={{ marginTop: 6 }}>Dato de referencia, no es asesoría legal. Confirme su caso con su contador.</div>
          </div>
          <div className="aviso aviso-ambar">
            <strong>Importante:</strong> esto es un prototipo. FacturaHN todavía <strong>no está autorizado ni registrado ante el SAR</strong> como sistema
            de facturación y no envía documentos al SAR. Para emitir documentos válidos necesita su CAI vigente y la modalidad de impresión que el SAR le
            autorice. Consulte siempre con su contador.
          </div>
          </div>
        </div>
      </section>

      <section id="precios" className={s.banda}>
        <div className={`contenedor ${s.seccion}`}>
          <h2 className={s.h2}>Precios</h2>
          <p className={s.ejemplo}>Precios de ejemplo, sólo como referencia. No son una oferta.</p>
          <div className="grid grid-3">
            {precios.map((p) => (
              <div key={p.n} className={`tarjeta ${p.destacado ? s.destacado : ""}`}>
                <h3>{p.n}</h3>
                <div className={s.precio}>
                  {p.p}
                  <span> /mes (ejemplo)</span>
                </div>
                <p className="suave">{p.d}</p>
                <a href={WHATSAPP} className={`btn ${p.destacado ? "btn-primario" : "btn-secundario"}`} target="_blank" rel="noopener noreferrer">
                  Consultar
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={`contenedor ${s.seccion} ${s.final}`}>
        <h2 className={s.h2}>Pruébelo ahora con datos de ejemplo</h2>
        <p className="suave">Emita una factura, una nota de crédito y vea cómo queda el PDF. Toma dos minutos.</p>
        <div className="fila" style={{ justifyContent: "center" }}>
          <BotonProbarDemo className={`btn btn-primario ${s.ctaGrande}`} />
          <a href={WHATSAPP} className={`btn btn-verde ${s.ctaGrande}`} target="_blank" rel="noopener noreferrer">
            WhatsApp +504 9534-1606
          </a>
        </div>
      </section>

      <footer className={s.pie}>
        <div className="contenedor">
          FacturaHN · Prototipo de demostración · Los datos de la demo son ficticios y se guardan sólo en su navegador.
        </div>
      </footer>
    </div>
  );
}
