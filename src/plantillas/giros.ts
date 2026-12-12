import type { GiroClave, Producto } from "@/dominio/tipos";

export interface CampoGiro {
  clave: string;
  etiqueta: string;
  tipo: "texto" | "fecha" | "numero";
  placeholder?: string;
}

export interface PlantillaGiro {
  clave: GiroClave;
  nombre: string;
  icono: string;
  descripcion: string;
  productos: Omit<Producto, "id">[];
  camposExtra: CampoGiro[];
  notaPie: string;
}

export const PLANTILLAS: Record<GiroClave, PlantillaGiro> = {
  hotel: {
    clave: "hotel",
    nombre: "Hotel / hospedaje",
    icono: "🏨",
    descripcion: "Habitaciones con ISV 15 % más el 4 % de impuesto turístico, datos del huésped y estadía.",
    productos: [
      { codigo: "HAB-STD", descripcion: "Habitación estándar (noche)", precio: 1450, impuesto: "ISV15", cargos: ["TASA_TURISTICA"], unidad: "noche" },
      { codigo: "HAB-DBL", descripcion: "Habitación doble (noche)", precio: 1950, impuesto: "ISV15", cargos: ["TASA_TURISTICA"], unidad: "noche" },
      { codigo: "HAB-SUI", descripcion: "Suite (noche)", precio: 3200, impuesto: "ISV15", cargos: ["TASA_TURISTICA"], unidad: "noche" },
      { codigo: "DES", descripcion: "Desayuno buffet", precio: 260, impuesto: "ISV15", unidad: "c/u" },
      { codigo: "LAV", descripcion: "Servicio de lavandería", precio: 180, impuesto: "ISV15", unidad: "servicio" },
      { codigo: "MINI-CER", descripcion: "Minibar – cerveza nacional", precio: 60, impuesto: "ISV18", unidad: "c/u" },
      { codigo: "SAL", descripcion: "Alquiler de salón de eventos", precio: 6500, impuesto: "ISV15", unidad: "día" },
    ],
    camposExtra: [
      { clave: "huesped", etiqueta: "Huésped", tipo: "texto", placeholder: "Nombre del huésped" },
      { clave: "documentoHuesped", etiqueta: "Identidad / pasaporte", tipo: "texto" },
      { clave: "habitacion", etiqueta: "Habitación", tipo: "texto", placeholder: "204" },
      { clave: "fechaEntrada", etiqueta: "Entrada", tipo: "fecha" },
      { clave: "fechaSalida", etiqueta: "Salida", tipo: "fecha" },
    ],
    notaPie: "Hora de salida: 12:00 m. Gracias por hospedarse con nosotros.",
  },
  restaurante: {
    clave: "restaurante",
    nombre: "Restaurante / cafetería",
    icono: "🍽️",
    descripcion: "Comidas al 15 %, bebidas alcohólicas al 18 %, mesa y mesero en la factura.",
    productos: [
      { codigo: "BAL", descripcion: "Baleada sencilla", precio: 35, impuesto: "ISV15", unidad: "c/u" },
      { codigo: "PLT-TIP", descripcion: "Plato típico", precio: 185, impuesto: "ISV15", unidad: "c/u" },
      { codigo: "SOP-CAR", descripcion: "Sopa de caracol", precio: 240, impuesto: "ISV15", unidad: "c/u" },
      { codigo: "POL", descripcion: "Pollo con tajadas", precio: 165, impuesto: "ISV15", unidad: "c/u" },
      { codigo: "REF", descripcion: "Refresco natural", precio: 45, impuesto: "ISV15", unidad: "c/u" },
      { codigo: "CER", descripcion: "Cerveza nacional", precio: 55, impuesto: "ISV18", unidad: "c/u" },
      { codigo: "VIN", descripcion: "Copa de vino", precio: 120, impuesto: "ISV18", unidad: "c/u" },
    ],
    camposExtra: [
      { clave: "mesa", etiqueta: "Mesa", tipo: "texto", placeholder: "5" },
      { clave: "mesero", etiqueta: "Atendió", tipo: "texto" },
      { clave: "comensales", etiqueta: "Comensales", tipo: "numero" },
    ],
    notaPie: "La propina es voluntaria y no forma parte de la base del ISV.",
  },
  comercio: {
    clave: "comercio",
    nombre: "Tienda / comercio",
    icono: "🛒",
    descripcion: "Productos exentos de la canasta básica y gravados en la misma factura.",
    productos: [
      { codigo: "ARR", descripcion: "Arroz 1 lb", precio: 18, impuesto: "EXENTO", unidad: "lb" },
      { codigo: "FRI", descripcion: "Frijoles rojos 1 lb", precio: 22, impuesto: "EXENTO", unidad: "lb" },
      { codigo: "HUE", descripcion: "Huevos (cartón 30)", precio: 125, impuesto: "EXENTO", unidad: "cartón" },
      { codigo: "DET", descripcion: "Detergente 1 kg", precio: 78, impuesto: "ISV15", unidad: "c/u" },
      { codigo: "GAS", descripcion: "Gaseosa 3 L", precio: 62, impuesto: "ISV15", unidad: "c/u" },
      { codigo: "CIG", descripcion: "Cigarrillos (cajetilla)", precio: 75, impuesto: "ISV18", unidad: "c/u" },
    ],
    camposExtra: [{ clave: "vendedor", etiqueta: "Vendedor", tipo: "texto" }],
    notaPie: "Cambios dentro de 8 días con esta factura.",
  },
  servicios: {
    clave: "servicios",
    nombre: "Servicios profesionales",
    icono: "💼",
    descripcion: "Honorarios, consultorías y mantenimiento con período y proyecto.",
    productos: [
      { codigo: "HON", descripcion: "Honorarios profesionales", precio: 5000, impuesto: "ISV15", unidad: "servicio" },
      { codigo: "CON-H", descripcion: "Consultoría (hora)", precio: 950, impuesto: "ISV15", unidad: "hora" },
      { codigo: "MAN", descripcion: "Mantenimiento mensual", precio: 3500, impuesto: "ISV15", unidad: "mes" },
    ],
    camposExtra: [
      { clave: "proyecto", etiqueta: "Proyecto / caso", tipo: "texto" },
      { clave: "periodo", etiqueta: "Período", tipo: "texto", placeholder: "Diciembre 2026" },
    ],
    notaPie: "Pagadero a 30 días. Gracias por su confianza.",
  },
};

export const LISTA_GIROS = Object.values(PLANTILLAS);
