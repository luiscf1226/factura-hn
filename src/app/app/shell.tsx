"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { cargarDemo } from "@/datos/demo";
import { ahoraHN } from "@/dominio/fechas";
import { useDatos } from "./datos-contexto";
import styles from "./shell.module.css";

const NAV = [
  { href: "/app", texto: "Panel" },
  { href: "/app/documentos", texto: "Documentos" },
  { href: "/app/documentos/nuevo", texto: "+ Emitir" },
  { href: "/app/emisores", texto: "Negocios" },
  { href: "/app/talonarios", texto: "Talonarios" },
  { href: "/app/clientes", texto: "Clientes" },
  { href: "/app/descuentos", texto: "Descuentos" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { listo, emisores, emisorActivo, setEmisorActivo, repo, recargar } = useDatos();
  const [ocupado, setOcupado] = useState(false);
  const esImpresion = path.startsWith("/app/documentos/ver");

  async function reiniciar() {
    if (!confirm("Esto borra los datos de este navegador y vuelve a cargar el hotel y el restaurante de ejemplo. ¿Continuar?")) return;
    setOcupado(true);
    await cargarDemo(repo, ahoraHN());
    await recargar();
    setOcupado(false);
    router.push("/app");
  }

  async function borrarTodo() {
    if (!confirm("¿Borrar todos los datos guardados en este navegador?")) return;
    await repo.vaciar();
    await recargar();
    router.push("/app");
  }

  return (
    <div className={styles.app}>
      <header className={`${styles.barra} no-imprimir`}>
        <div className={`contenedor ${styles.barraInterior}`}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoMarca}>F</span> FacturaHN
          </Link>
          <nav className={styles.nav} aria-label="Principal">
            {NAV.map((n) => {
              const activo = n.href === "/app" ? path === "/app" : path === n.href || (n.href !== "/app/documentos" && path.startsWith(n.href)) || (n.href === "/app/documentos" && path === "/app/documentos");
              return (
                <Link key={n.href} href={n.href} className={activo ? styles.navActivo : undefined}>
                  {n.texto}
                </Link>
              );
            })}
          </nav>
          <div className={styles.acciones}>
            {emisores.length > 0 && (
              <select
                aria-label="Negocio activo"
                value={emisorActivo}
                onChange={(e) => setEmisorActivo(e.target.value)}
                className={styles.selector}
              >
                <option value="todos">Todos los negocios</option>
                {emisores.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombreComercial}
                  </option>
                ))}
              </select>
            )}
            <button className="btn btn-secundario btn-chico" onClick={reiniciar} disabled={ocupado}>
              {emisores.length ? "Reiniciar demo" : "Cargar demo"}
            </button>
            {emisores.length > 0 && (
              <button className="btn btn-peligro btn-chico" onClick={borrarTodo}>
                Borrar todo
              </button>
            )}
          </div>
        </div>
      </header>
      {!esImpresion && (
        <div className={`${styles.franja} no-imprimir`}>
          Prototipo de demostración: los datos se guardan sólo en este navegador. Los CAI y RTN de ejemplo son ficticios.
        </div>
      )}
      <main className={esImpresion ? undefined : `contenedor ${styles.main}`}>{listo ? children : <p className="suave">Cargando…</p>}</main>
    </div>
  );
}
