// Liga: partidas programadas entre jugadores, torneos, ligas y clasificación.
//
// Es otra cosa que `data/partidas.js`: aquello es la mesa de un jugador (sus
// cartas y el estado de sus operativos durante una partida); esto es el
// calendario compartido, quién juega contra quién, cuándo y cómo quedó. Se
// tocan en un punto: una partida en curso guarda por jugador el estado de sus
// operativos en `partida_estados` (ver `guardarEstadoJugador` en appwrite.js).
//
// Lógica sin pantalla ni red, para poder probarla con `node --test`. Las
// escrituras de partidas las valida la Function `partidas` de app-write, que
// tiene sus propias reglas (`functions/partidas/src/reglas.js`); lo de aquí
// solo decide qué botones enseñar.

export const ESTADOS_PARTIDA = {
  pendiente: "Pendiente",
  en_curso: "En curso",
  cerrada: "Cerrada",
  cancelada: "Cancelada",
};

/** Lo que pone `delete_account` en el lado de quien borró su cuenta. */
export const JUGADOR_ELIMINADO = "eliminado";
export const MAX_ESTADO_JUGADOR = 65535;

export const esMaster = (usuario) => Boolean(usuario?.labels?.includes("master"));

export const juegaEn = (partida, userId) => partida.jugadorA === userId || partida.jugadorB === userId;

/** Los dos jugadores o un master: quien puede empezar, cerrar o cancelar. */
export const puedeGestionar = (partida, usuario) => esMaster(usuario) || juegaEn(partida, usuario?.$id);

/** "a", "b" o "empate"; null si la partida no está cerrada. */
export function ganador(partida) {
  if (partida.estado !== "cerrada") return null;
  const a = partida.puntosA ?? 0;
  const b = partida.puntosB ?? 0;
  return a > b ? "a" : b > a ? "b" : "empate";
}

/**
 * La liga activa: la que tenga la fecha de inicio más cercana de las ya
 * empezadas. Si ninguna ha empezado, la próxima, para que la clasificación
 * diga qué viene en vez de quedarse en blanco. Devuelve también hasta cuándo
 * dura: el inicio de la siguiente, o abierta si no hay otra.
 */
export function ligaActiva(ligas, ahora = new Date()) {
  const orden = [...ligas].sort((x, y) => new Date(x.inicio) - new Date(y.inicio));
  const empezadas = orden.filter((l) => new Date(l.inicio) <= ahora);
  const liga = empezadas.at(-1) || orden[0] || null;
  return liga ? { liga, ...periodoDe(liga, orden) } : null;
}

/** [desde, hasta) de una liga: hasta el inicio de la siguiente. */
export function periodoDe(liga, ligas) {
  const siguiente = [...ligas]
    .filter((l) => new Date(l.inicio) > new Date(liga.inicio))
    .sort((x, y) => new Date(x.inicio) - new Date(y.inicio))[0];
  return { desde: liga.inicio, hasta: siguiente?.inicio || null };
}

/**
 * Tabla de clasificación a partir de partidas cerradas. Ordena por victorias,
 * luego menos derrotas, luego diferencia de puntos y por último el nombre.
 * Los lados anonimizados al borrar una cuenta no puntúan.
 */
export function clasificacion(partidas, nombreDe = (id) => id) {
  const filas = new Map();
  const fila = (id) => {
    if (!filas.has(id)) filas.set(id, { id, nombre: nombreDe(id), jugadas: 0, victorias: 0, empates: 0, derrotas: 0, favor: 0, contra: 0 });
    return filas.get(id);
  };
  for (const p of partidas) {
    const g = ganador(p);
    if (!g) continue;
    for (const lado of ["a", "b"]) {
      const id = lado === "a" ? p.jugadorA : p.jugadorB;
      if (!id || id === JUGADOR_ELIMINADO) continue;
      const f = fila(id);
      f.jugadas += 1;
      f.favor += (lado === "a" ? p.puntosA : p.puntosB) ?? 0;
      f.contra += (lado === "a" ? p.puntosB : p.puntosA) ?? 0;
      if (g === "empate") f.empates += 1;
      else if (g === lado) f.victorias += 1;
      else f.derrotas += 1;
    }
  }
  return [...filas.values()]
    .map((f) => ({ ...f, diferencia: f.favor - f.contra }))
    .sort((x, y) =>
      y.victorias - x.victorias || x.derrotas - y.derrotas || y.diferencia - x.diferencia
      || String(x.nombre).localeCompare(String(y.nombre), "es"));
}

/**
 * El calendario en tres grupos: en curso, pendientes (por fecha, las que se
 * pasaron sin jugar primero) y las ya jugadas o canceladas, más recientes
 * arriba.
 */
export function agruparCalendario(partidas) {
  const porFecha = (x, y) => new Date(x.fecha) - new Date(y.fecha);
  return {
    enCurso: partidas.filter((p) => p.estado === "en_curso").sort(porFecha),
    pendientes: partidas.filter((p) => p.estado === "pendiente").sort(porFecha),
    jugadas: partidas.filter((p) => p.estado === "cerrada" || p.estado === "cancelada").sort((x, y) => porFecha(y, x)),
  };
}

/** El estado de los operativos de un jugador, como texto para su fila. */
export function serializarEstado(estado) {
  const texto = JSON.stringify(estado ?? {});
  if (texto.length > MAX_ESTADO_JUGADOR) throw new Error("El estado de la partida es demasiado grande para guardarlo.");
  return texto;
}

export function leerEstado(fila) {
  try {
    const valor = JSON.parse(fila?.estado || "{}");
    return valor && typeof valor === "object" ? valor : {};
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------------------
// Fechas: el formulario trabaja con `datetime-local` (hora local, sin zona) y
// Appwrite con ISO en UTC.

const dos = (n) => String(n).padStart(2, "0");

export function aCampoFecha(iso) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

export function deCampoFecha(valor) {
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export const fechaLegible = (iso) =>
  new Date(iso).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export const diaLegible = (iso) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
