// Marcadores de reglas de Kill Team para llevar el estado de cada operativo
// durante una partida. Es maquetación de juego, no contenido de una baraja:
// por eso vive aquí y no en el bucket, igual que los iconos de `src/icons/`.
// Los nombres son los términos de las propias barajas («orden de Trabarse»,
// «Ocultarse», «herido», «ofuscado», «punto de inflexión»); las descripciones,
// un recordatorio propio de una línea, no el texto de las reglas.
//
// Cada marcador declara cómo se maneja, y el modo partida pinta su control a
// partir de eso sin saber nada del marcador concreto:
//
//   tipo "exclusivo"  una opción de varias (orden, activación)
//   tipo "alternar"   sí/no (ofuscado, contraataque usado)
//   tipo "contador"   un número entre `min` y `max` (modificador de LPA)
//   tipo "heridas"    el daño encajado, con su tope en el atributo Heridas
//   tipo "derivado"   no se marca: se calcula de los demás (herido, incapacitado)
//
// `alNuevaRonda` dice qué le pasa al empezar un punto de inflexión: "reiniciar"
// lo devuelve a su `defecto`; sin campo, se queda como estaba.
//
// Para añadir un marcador basta con una entrada más: el panel, los naipes y el
// paso de ronda la recogen solos. Las fichas propias de cada facción no van
// aquí: salen del bloque `fichas` de su baraja (ver `fichasDeFaccion`).

export const MARCADORES = [
  {
    id: "orden",
    tipo: "exclusivo",
    label: "Orden",
    defecto: "ocultarse",
    opciones: [
      { id: "trabarse", label: "Trabarse", abrev: "T", color: "#C7431F" },
      { id: "ocultarse", label: "Ocultarse", abrev: "O", color: "#2F6FB8" },
    ],
    descripcion: "La orden que lleva el operativo: se elige al activarlo.",
  },
  {
    id: "activacion",
    tipo: "exclusivo",
    label: "Activación",
    defecto: "preparado",
    alNuevaRonda: "reiniciar",
    opciones: [
      { id: "preparado", label: "Preparado", abrev: "", color: "#1F7A6D" },
      { id: "activado", label: "Activado", abrev: "", color: "#5A6B7A" },
    ],
    descripcion: "Preparado hasta que termina su activación; vuelve a estarlo en cada punto de inflexión.",
  },
  {
    id: "heridas",
    tipo: "heridas",
    label: "Heridas",
    defecto: 0,
    descripcion: "Daño encajado. El máximo es el atributo Heridas de su ficha de datos.",
  },
  {
    id: "herido",
    tipo: "derivado",
    label: "Herido",
    abrev: "H",
    color: "#E0A83C",
    // Le quedan menos de la mitad de sus heridas, sin estar incapacitado.
    calcular: ({ restantes, maximo }) => maximo > 0 && restantes > 0 && restantes < maximo / 2,
    descripcion: "Le quedan menos de la mitad de sus heridas.",
  },
  {
    id: "incapacitado",
    tipo: "derivado",
    label: "Incapacitado",
    abrev: "✕",
    color: "#F97066",
    calcular: ({ restantes, maximo }) => maximo > 0 && restantes <= 0,
    descripcion: "Sin heridas: se retira del tablero.",
  },
  {
    id: "ofuscado",
    tipo: "alternar",
    label: "Ofuscado",
    abrev: "Of",
    color: "#8B6FD0",
    defecto: false,
    descripcion: "Para recordar que está ofuscado ante el tirador que se esté resolviendo.",
  },
  {
    id: "contraataque",
    tipo: "alternar",
    label: "Contraataque usado",
    abrev: "C",
    color: "#8A6414",
    defecto: false,
    alNuevaRonda: "reiniciar",
    descripcion: "Ya ha contraatacado en este punto de inflexión.",
  },
  {
    id: "lpa",
    tipo: "contador",
    label: "Modificador de LPA",
    abrev: "LPA",
    color: "#D9534F",
    defecto: 0,
    min: -2,
    max: 2,
    descripcion: "Cambios temporales a su LPA (por ejemplo, de un arma aturdidora).",
  },
];

const POR_ID = new Map(MARCADORES.map((m) => [m.id, m]));

export const marcadorDe = (id) => POR_ID.get(id) || null;

/** El estado de un operativo recién puesto en la mesa: cada marcador en su defecto. */
export function estadoInicial() {
  const estado = {};
  for (const m of MARCADORES) if (m.tipo !== "derivado") estado[m.id] = m.defecto;
  estado.fichas = [];
  return estado;
}

/** Heridas máximas de una ficha de datos (`stats.her`, texto como "9"). 0 si no se sabe. */
export function heridasMaximas(carta) {
  const n = parseInt(carta?.stats?.her, 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** El estado completo, con los marcadores derivados ya calculados. */
export function conDerivados(estado, maximo) {
  const completo = { ...estadoInicial(), ...estado };
  const restantes = Math.max(0, maximo - (completo.heridas || 0));
  const contexto = { ...completo, restantes, maximo };
  for (const m of MARCADORES) if (m.tipo === "derivado") completo[m.id] = m.calcular(contexto);
  completo.restantes = restantes;
  completo.maximo = maximo;
  return completo;
}

/** Aplica el cambio de punto de inflexión a un estado: reinicia lo que lo pide. */
export function alNuevaRonda(estado) {
  const nuevo = { ...estado };
  for (const m of MARCADORES) if (m.alNuevaRonda === "reiniciar") nuevo[m.id] = m.defecto;
  return nuevo;
}

/** Valor acotado de un marcador, para que una entrada rara no rompa el panel. */
export function acotar(marcador, valor, maximo = 0) {
  switch (marcador.tipo) {
    case "exclusivo":
      return marcador.opciones.some((o) => o.id === valor) ? valor : marcador.defecto;
    case "alternar":
      return Boolean(valor);
    case "contador":
      return Math.min(marcador.max, Math.max(marcador.min, Number(valor) || 0));
    case "heridas": {
      const n = Math.max(0, Math.round(Number(valor) || 0));
      return maximo > 0 ? Math.min(maximo, n) : n;
    }
    default:
      return valor;
  }
}

/**
 * Las fichas propias de una facción como marcadores que se pueden poner y
 * quitar a un operativo: una por nombre, con su imagen o su texto. Salen del
 * bloque `fichas` de la baraja; las numeradas del mazo universal no tienen
 * sentido aquí, así que una baraja de más de veinte se ignora.
 */
export function fichasDeFaccion(fichas) {
  const lista = Array.isArray(fichas?.lista) ? fichas.lista : [];
  if (lista.length > 20) return [];
  const vistos = new Set();
  return lista
    .filter((f) => f?.nombre && !vistos.has(f.nombre) && vistos.add(f.nombre))
    .map((f) => ({ id: f.nombre, label: f.nombre, imagen: f.imagen || null, texto: f.texto || "" }));
}

/** Las marcas cortas que asoman en el naipe de un operativo, en orden de lectura. */
export function marcasCortas(estado) {
  const marcas = [];
  for (const m of MARCADORES) {
    const valor = estado[m.id];
    if (m.tipo === "exclusivo") {
      const op = m.opciones.find((o) => o.id === valor);
      if (op?.abrev) marcas.push({ id: m.id, texto: op.abrev, color: op.color, titulo: op.label });
    } else if ((m.tipo === "alternar" || m.tipo === "derivado") && valor) {
      marcas.push({ id: m.id, texto: m.abrev, color: m.color, titulo: m.label });
    } else if (m.tipo === "contador" && valor) {
      marcas.push({ id: m.id, texto: `${m.abrev}${valor > 0 ? "+" : ""}${valor}`, color: m.color, titulo: m.label });
    }
  }
  return marcas;
}
