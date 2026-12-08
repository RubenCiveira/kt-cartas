// Partidas: una banda (o una selección de operativos de una baraja de equipo)
// llevada a la mesa, con qué cartas de su baraja están en juego, qué barajas
// auxiliares se consultan a los lados y el estado de cada operativo.
//
// Como un mazo de impresión, guarda **referencias** y no copias: `cartaId` de
// cada operativo y de cada carta en juego, y la `clave` de cada baraja
// auxiliar. Una errata corregida se ve en la partida siguiente sin tocar nada.
//
// La misma «mesa» sirve para dos cosas:
//
// - **Partidas de liga** (`partidas` de Appwrite, ver `data/liga.js`): la fila
//   compartida dice quién juega, con qué facción y en qué punto de inflexión
//   van; la mesa de cada jugador se guarda en su fila de `partida_estados`
//   (`estadoDeMesa` / `mesaDeEstado`), que solo él puede escribir.
// - **Partidas libres**: sin rival registrado, en `localStorage`
//   (`kt-partidas-v1`, `usePartidas()`), para probar o jugar fuera de la liga.

import { useCallback, useEffect, useState } from "react";
import { acotar, alNuevaRonda, estadoInicial, marcadorDe } from "./marcadores.js";

export const CLAVE_PARTIDAS = "kt-partidas-v1";
export const MAX_NOMBRE_PARTIDA = 120;

/** Un id propio para partidas y operativos sueltos; corto y sin dependencias. */
export function nuevoId(prefijo = "p") {
  const azar = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefijo}-${azar.replace(/-/g, "").slice(0, 16)}`;
}

// ---------------------------------------------------------------------------
// Qué se puede llevar a la mesa

/** Una carta que no es un operativo: ardides, equipo, reglas de facción… */
export const esCartaDeApoyo = (c) => c.tipo !== "datacard" && !c.continuacion;

/**
 * Las cartas de apoyo de una baraja agrupadas por tipo, en el orden de la
 * baraja. Lo que se ofrece al montar la partida además de los operativos.
 */
export function cartasDeApoyo(cartas = []) {
  const grupos = new Map();
  for (const c of cartas) {
    if (!esCartaDeApoyo(c)) continue;
    if (!grupos.has(c.tipo)) grupos.set(c.tipo, []);
    grupos.get(c.tipo).push(c);
  }
  return [...grupos.entries()].map(([tipo, lista]) => ({ tipo, cartas: lista }));
}

/**
 * Qué cartas de apoyo entran por defecto: todo menos el equipo, que es lo que
 * se elige en cada partida. Reglas de facción y ardides se usan siempre.
 */
export const enJuegoPorDefecto = (c) => esCartaDeApoyo(c) && c.tipo !== "equipo";

/** Los miembros de una banda guardada, tal cual: con su id, carta y nombre. */
export const operadoresDeBanda = (banda) => (banda?.operadores || []).map((op) => ({ ...op }));

/** Sin banda: un operativo de cada ficha de datos, con el título de nombre. */
export function operadoresDeBaraja(operativos) {
  return operativos.map((op) => ({ id: nuevoId("op"), cartaId: op.cartaId, titulo: op.titulo, nombre: op.titulo }));
}

// ---------------------------------------------------------------------------
// Alta, validación y paso de ronda

export function crearPartida({ nombre, faccion, bandaId = null, operadores, cartas = [], auxiliares = [] }, ahora = new Date()) {
  const limpio = typeof nombre === "string" ? nombre.trim() : "";
  if (!limpio || limpio.length > MAX_NOMBRE_PARTIDA) {
    throw new Error(`El nombre de la partida debe tener entre 1 y ${MAX_NOMBRE_PARTIDA} caracteres.`);
  }
  if (typeof faccion !== "string" || !faccion) throw new Error("Elige tu baraja de operadores.");
  if (!Array.isArray(operadores) || !operadores.length) throw new Error("Pon al menos un operativo en juego.");
  const ids = new Set();
  for (const op of operadores) {
    if (!op?.id || ids.has(op.id) || !op.cartaId || !op.nombre) {
      throw new Error("Cada operativo necesita un identificador único, su carta y un nombre.");
    }
    ids.add(op.id);
  }
  return {
    id: nuevoId("partida"),
    nombre: limpio,
    creada: ahora.toISOString(),
    faccion,
    bandaId,
    operadores: operadores.map(({ id, cartaId, titulo, nombre: n }) => ({ id, cartaId, titulo, nombre: n })),
    cartas: [...new Set(cartas)],
    auxiliares: [...new Set(auxiliares)].filter((clave) => clave !== faccion),
    ronda: 1,
    pm: 0,
    pv: 0,
    estados: Object.fromEntries(operadores.map((op) => [op.id, estadoInicial()])),
  };
}

/** El estado de un operativo, siempre completo aunque la partida sea antigua. */
export const estadoDe = (partida, opId) => ({ ...estadoInicial(), ...(partida?.estados?.[opId] || {}) });

/** Cambia un marcador de un operativo, acotado a lo que admite. */
export function marcar(partida, opId, marcadorId, valor, maximo = 0) {
  const actual = estadoDe(partida, opId);
  const m = marcadorDe(marcadorId);
  const nuevo = m ? acotar(m, valor, maximo) : valor;
  return { ...partida, estados: { ...partida.estados, [opId]: { ...actual, [marcadorId]: nuevo } } };
}

/** Pone o quita una ficha de facción de un operativo. */
export function alternarFicha(partida, opId, fichaId) {
  const actual = estadoDe(partida, opId);
  const fichas = actual.fichas.includes(fichaId) ? actual.fichas.filter((f) => f !== fichaId) : [...actual.fichas, fichaId];
  return { ...partida, estados: { ...partida.estados, [opId]: { ...actual, fichas } } };
}

/** Nuevo punto de inflexión: reinicia los marcadores que lo piden en todos los operativos. */
export function nuevaRonda(partida) {
  return {
    ...partida,
    ronda: partida.ronda + 1,
    estados: Object.fromEntries(partida.operadores.map((op) => [op.id, alNuevaRonda(estadoDe(partida, op.id))])),
  };
}

// ---------------------------------------------------------------------------
// De referencias a cartas

/**
 * Lo que la pantalla necesita para pintar la partida: la baraja, cada
 * operativo con sus cartas (`datos`, ficha y continuación), las cartas de
 * apoyo y las barajas auxiliares. Lo que ya no existe se devuelve aparte en
 * `faltan`, en vez de desaparecer en silencio.
 */
export function resolverPartida(partida, barajas) {
  const baraja = barajas.find((b) => b.clave === partida.faccion) || null;
  const cartas = baraja?.cartas || [];
  const faltan = [];
  const operadores = partida.operadores.map((op) => {
    const ficha = cartas.find((c) => c.id === op.cartaId);
    const titulo = ficha?.titulo || op.titulo;
    const datos = ficha ? cartas.filter((c) => c.titulo === titulo && (c.tipo === "datacard" || c.continuacion)) : [];
    if (!ficha) faltan.push(op.nombre);
    return { ...op, titulo, ficha: ficha || null, datos };
  });
  const apoyo = partida.cartas.map((id) => cartas.find((c) => c.id === id)).filter(Boolean);
  const auxiliares = partida.auxiliares.map((clave) => barajas.find((b) => b.clave === clave)).filter(Boolean);
  return { baraja, operadores, apoyo, auxiliares, faltan };
}

// ---------------------------------------------------------------------------
// Partidas de liga: la mesa de un jugador dentro de su fila de `partida_estados`

export const VERSION_MESA = 1;

/** El lado ("a" o "b") de un usuario en una partida de liga; null si no juega. */
export function ladoEnLiga(partida, userId) {
  if (partida?.jugadorA === userId) return "a";
  if (partida?.jugadorB === userId) return "b";
  return null;
}

/** Facción y banda de un lado de la partida de liga. */
export const faccionDeLado = (partida, lado) =>
  lado === "a" ? { faccion: partida.faccionA, bandaId: partida.bandaA || null } : { faccion: partida.faccionB, bandaId: partida.bandaB || null };

/**
 * Lo que se guarda en `partida_estados.estado`: la mesa sin lo que ya está en
 * la fila compartida (nombre, facción). `ronda` sí va: es el último punto de
 * inflexión que este jugador ha aplicado a sus operativos, y compararlo con el
 * `turno` del servidor es como se sabe que el rival ya ha pasado al siguiente.
 */
export function estadoDeMesa(mesa) {
  const { operadores, cartas, auxiliares, ronda, pm, pv, estados, bandaId } = mesa;
  return { version: VERSION_MESA, bandaId: bandaId || null, operadores, cartas, auxiliares, ronda, pm, pv, estados };
}

/**
 * La mesa de un jugador a partir de su fila de estado. `null` si todavía no
 * la ha montado (la Function crea la fila con `{}` al empezar la partida).
 */
export function mesaDeEstado(estado, partida, lado, nombre) {
  if (!estado || !Array.isArray(estado.operadores) || !estado.operadores.length) return null;
  const { faccion } = faccionDeLado(partida, lado);
  return {
    id: partida.$id,
    nombre,
    faccion,
    bandaId: estado.bandaId || null,
    operadores: estado.operadores,
    cartas: Array.isArray(estado.cartas) ? estado.cartas : [],
    auxiliares: Array.isArray(estado.auxiliares) ? estado.auxiliares : [],
    ronda: Number.isInteger(estado.ronda) && estado.ronda > 0 ? estado.ronda : partida.turno || 1,
    pm: Number(estado.pm) || 0,
    pv: Number(estado.pv) || 0,
    estados: estado.estados && typeof estado.estados === "object" ? estado.estados : {},
  };
}

/**
 * Pasar de punto de inflexión en una partida de liga, con el `turno` recién
 * leído del servidor. Si el rival ya lo pasó (`turno` por delante de la mesa),
 * solo se ponen al día los operativos propios: sumar otra vez saltaría uno.
 * Devuelve la mesa nueva y, si hay que avisar al servidor, el turno a enviar.
 */
export function rondaDeLiga(mesa, turnoServidor) {
  if (turnoServidor > mesa.ronda) {
    return { mesa: { ...nuevaRonda(mesa), ronda: turnoServidor }, turno: null };
  }
  const siguiente = nuevaRonda(mesa);
  return { mesa: siguiente, turno: siguiente.ronda };
}

// ---------------------------------------------------------------------------
// Partidas libres: almacenamiento en este navegador

function leerPartidas() {
  try {
    const crudo = JSON.parse(window.localStorage.getItem(CLAVE_PARTIDAS) || "[]");
    return Array.isArray(crudo) ? crudo.filter((p) => p && typeof p.id === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Las partidas de este navegador. Sin almacenamiento (navegación privada) la
 * partida sigue en memoria, solo que no sobrevive a una recarga.
 */
export function usePartidas() {
  const [partidas, setPartidas] = useState(leerPartidas);

  useEffect(() => {
    try {
      window.localStorage.setItem(CLAVE_PARTIDAS, JSON.stringify(partidas));
    } catch {
      // sin almacenamiento: la partida vive solo en memoria
    }
  }, [partidas]);

  const crear = useCallback((datos) => {
    const partida = crearPartida(datos);
    setPartidas((previas) => [partida, ...previas]);
    return partida;
  }, []);

  /** `cambio` es una función partida → partida, para encadenar sin carreras. */
  const actualizar = useCallback((id, cambio) => {
    setPartidas((previas) => previas.map((p) => (p.id === id ? cambio(p) : p)));
  }, []);

  const borrar = useCallback((id) => setPartidas((previas) => previas.filter((p) => p.id !== id)), []);

  return { partidas, crear, actualizar, borrar };
}
