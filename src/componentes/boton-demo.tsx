"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cargarDemo } from "@/datos/demo";
import { obtenerRepositorio } from "@/datos/repositorio";
import { ahoraHN } from "@/dominio/fechas";

export function BotonProbarDemo({ className = "btn btn-primario", texto = "Probar demo" }: { className?: string; texto?: string }) {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);
  return (
    <button
      className={className}
      disabled={cargando}
      onClick={async () => {
        setCargando(true);
        await cargarDemo(obtenerRepositorio(), ahoraHN());
        // recarga completa para que el panel lea los datos nuevos
        window.location.href = "/app";
        router.prefetch("/app");
      }}
    >
      {cargando ? "Cargando demo…" : texto}
    </button>
  );
}
