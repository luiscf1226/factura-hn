import type { Cliente, DocumentoFiscal, Emisor, Talonario } from "@/dominio/tipos";
import type { CatalogoDescuentos } from "@/descuentos/tipos";

/**
 * Contrato de persistencia. La lógica de negocio sólo depende de esta
 * interfaz (asíncrona), así que cambiar localStorage por una base de datos
 * (Postgres, Supabase, una API propia) es implementar otra clase.
 */
export interface Coleccion<T extends { id: string }> {
  listar(): Promise<T[]>;
  obtener(id: string): Promise<T | undefined>;
  guardar(item: T): Promise<T>;
  eliminar(id: string): Promise<void>;
}

export interface Repositorio {
  emisores: Coleccion<Emisor>;
  talonarios: Coleccion<Talonario>;
  clientes: Coleccion<Cliente>;
  documentos: Coleccion<DocumentoFiscal>;
  /** Versiones del catálogo de descuentos de ley (una activa). */
  catalogosDescuento: Coleccion<CatalogoDescuentos>;
  /**
   * Guarda el documento y el talonario actualizado en una sola operación.
   * En una BD real esto es una transacción con bloqueo del talonario.
   */
  emitir(documento: DocumentoFiscal, talonario: Talonario): Promise<void>;
  /** Borra todo. */
  vaciar(): Promise<void>;
}

export interface AlmacenClaveValor {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

/** Almacén en memoria (pruebas y SSR). */
export class AlmacenMemoria implements AlmacenClaveValor {
  private m = new Map<string, string>();
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

const PREFIJO = "factura-hn:v1:";

class ColeccionKV<T extends { id: string }> implements Coleccion<T> {
  constructor(
    private readonly almacen: AlmacenClaveValor,
    private readonly nombre: string,
  ) {}
  leer(): T[] {
    const raw = this.almacen.getItem(PREFIJO + this.nombre);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as T[];
    } catch {
      return [];
    }
  }
  escribir(items: T[]) {
    this.almacen.setItem(PREFIJO + this.nombre, JSON.stringify(items));
  }
  async listar() {
    return this.leer();
  }
  async obtener(id: string) {
    return this.leer().find((x) => x.id === id);
  }
  async guardar(item: T) {
    const items = this.leer();
    const i = items.findIndex((x) => x.id === item.id);
    if (i >= 0) items[i] = item;
    else items.push(item);
    this.escribir(items);
    return item;
  }
  async eliminar(id: string) {
    this.escribir(this.leer().filter((x) => x.id !== id));
  }
  limpiar() {
    this.almacen.removeItem(PREFIJO + this.nombre);
  }
}

export class RepositorioLocal implements Repositorio {
  readonly emisores: ColeccionKV<Emisor>;
  readonly talonarios: ColeccionKV<Talonario>;
  readonly clientes: ColeccionKV<Cliente>;
  readonly documentos: ColeccionKV<DocumentoFiscal>;
  readonly catalogosDescuento: ColeccionKV<CatalogoDescuentos>;

  constructor(almacen: AlmacenClaveValor) {
    this.emisores = new ColeccionKV(almacen, "emisores");
    this.talonarios = new ColeccionKV(almacen, "talonarios");
    this.clientes = new ColeccionKV(almacen, "clientes");
    this.documentos = new ColeccionKV(almacen, "documentos");
    this.catalogosDescuento = new ColeccionKV(almacen, "catalogos-descuento");
  }

  async emitir(documento: DocumentoFiscal, talonario: Talonario) {
    const actual = await this.talonarios.obtener(talonario.id);
    if (!actual) throw new Error("Talonario no encontrado");
    if (actual.siguiente !== documento.correlativo) {
      throw new Error("El correlativo cambió mientras se emitía. Intente de nuevo.");
    }
    const docs = this.documentos.leer();
    if (docs.some((d) => d.talonarioId === talonario.id && d.correlativo === documento.correlativo)) {
      throw new Error("Ya existe un documento con ese número.");
    }
    docs.push(documento);
    this.documentos.escribir(docs);
    await this.talonarios.guardar(talonario);
  }

  async vaciar() {
    this.emisores.limpiar();
    this.talonarios.limpiar();
    this.clientes.limpiar();
    this.documentos.limpiar();
    this.catalogosDescuento.limpiar();
  }
}

let instancia: Repositorio | null = null;

/** Punto único para obtener el repositorio. Cambie aquí la implementación. */
export function obtenerRepositorio(): Repositorio {
  if (!instancia) {
    const almacen = typeof window !== "undefined" && window.localStorage ? window.localStorage : new AlmacenMemoria();
    instancia = new RepositorioLocal(almacen);
  }
  return instancia;
}

export function nuevoId(prefijo = ""): string {
  const r =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return prefijo + r;
}
