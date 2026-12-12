"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Cliente, DocumentoFiscal, Emisor, Talonario } from "@/dominio/tipos";
import { obtenerRepositorio, type Repositorio } from "@/datos/repositorio";
import type { CatalogoDescuentos } from "@/descuentos/tipos";
import { catalogoActivo } from "@/descuentos/catalogo";
import { CATALOGO_SEMILLA } from "@/descuentos/semilla/hn-2026-12";

interface Datos {
  listo: boolean;
  repo: Repositorio;
  emisores: Emisor[];
  talonarios: Talonario[];
  clientes: Cliente[];
  documentos: DocumentoFiscal[];
  catalogo: CatalogoDescuentos;
  recargar: () => Promise<void>;
  emisorActivo: string;
  setEmisorActivo: (id: string) => void;
}

const Ctx = createContext<Datos | null>(null);
const CLAVE_ACTIVO = "factura-hn:emisor-activo";

export function ProveedorDatos({ children }: { children: React.ReactNode }) {
  const repo = useMemo(() => obtenerRepositorio(), []);
  const [listo, setListo] = useState(false);
  const [emisores, setEmisores] = useState<Emisor[]>([]);
  const [talonarios, setTalonarios] = useState<Talonario[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [documentos, setDocumentos] = useState<DocumentoFiscal[]>([]);
  const [emisorActivo, setActivo] = useState("todos");
  const [catalogo, setCatalogo] = useState<CatalogoDescuentos>(CATALOGO_SEMILLA);

  const recargar = useCallback(async () => {
    const [e, t, c, d, cat] = await Promise.all([
      repo.emisores.listar(),
      repo.talonarios.listar(),
      repo.clientes.listar(),
      repo.documentos.listar(),
      catalogoActivo(repo),
    ]);
    setCatalogo(cat);
    setEmisores(e);
    setTalonarios(t);
    setClientes(c);
    setDocumentos(d.sort((a, b) => b.fechaEmision.localeCompare(a.fechaEmision) || b.correlativo - a.correlativo));
    setListo(true);
  }, [repo]);

  useEffect(() => {
    try {
      const a = localStorage.getItem(CLAVE_ACTIVO);
      if (a) setActivo(a);
    } catch {
      /* sin almacenamiento */
    }
    recargar();
  }, [recargar]);

  const setEmisorActivo = useCallback((id: string) => {
    setActivo(id);
    try {
      localStorage.setItem(CLAVE_ACTIVO, id);
    } catch {
      /* sin almacenamiento */
    }
  }, []);

  const activoValido = emisorActivo === "todos" || emisores.some((e) => e.id === emisorActivo) ? emisorActivo : "todos";

  return (
    <Ctx.Provider
      value={{ listo, repo, emisores, talonarios, clientes, documentos, catalogo, recargar, emisorActivo: activoValido, setEmisorActivo }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useDatos(): Datos {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDatos fuera de ProveedorDatos");
  return c;
}
