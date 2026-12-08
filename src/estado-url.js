// El estado de navegación vive en el hash: qué baraja, qué tipos de carta hay
// filtrados y qué carta está resaltada. Así una URL pegada en un chat abre
// exactamente lo mismo que estabas viendo, y recargar no te devuelve al
// principio.
//
//   #baraja=faccion:novitiates&tipos=datacard,equipo&carta=c7
//
// Sin `baraja` estás en la portada, y entonces `grupo` dice qué tipo de baraja
// tiene abierto (reglas, equipos, campañas):
//
//   #grupo=equipos
//
// Y los mazos de impresión son su propia pantalla, con el mazo abierto (o
// vacío, que es la lista):
//
//   #imprimir=68f0…
//
// Las partidas también: `#partidas=1` es la lista, `#partidas=nueva` el
// montaje y `#partidas=<id>` una partida en la mesa.
//
// Y la liga (calendario, clasificación y torneos), con la pestaña abierta:
//
//   #liga=calendario   #liga=clasificacion   #liga=torneo:68f0…
//
// Se escribe con replaceState a propósito: si cada carta abierta dejara una
// entrada en el historial, el botón «atrás» tardaría veinte pulsaciones en
// sacarte de la aplicación.

import { TIPOS } from "./data/tipos.js";
import { esTipoBaraja } from "./data/tipos-baraja.js";

const IDS_TIPO = new Set(TIPOS.map((t) => t.id));

// Todo lo que viene del hash es texto de fuera: se valida contra lo que existe
// de verdad y lo que no encaje se descarta en silencio.
export function leerHash() {
  const crudo = (window.location.hash || "").replace(/^#/, "");
  const p = new URLSearchParams(crudo);
  const grupo = p.get("grupo");
  const imprimir = p.get("imprimir");
  const partidas = p.get("partidas");
  const liga = p.get("liga");
  return {
    liga: liga === null ? null : liga && liga !== "1" ? liga : "calendario",
    partidas: partidas === null ? null : partidas || "1",
    // "1" es la lista de mazos; cualquier otra cosa, el id de uno concreto. El
    // id no se valida aquí: hasta que no llegan los mazos del usuario no se
    // sabe si existe, y de eso se encarga la pantalla.
    equipos: p.get("equipos") === "1",
    imprimir: imprimir === null ? null : imprimir || "1",
    baraja: p.get("baraja") || null,
    grupo: esTipoBaraja(grupo) ? grupo : null,
    tipos: (p.get("tipos") || "").split(",").filter((t) => IDS_TIPO.has(t)),
    carta: p.get("carta") || null,
  };
}

export function componerHash({ liga, partidas, equipos, imprimir, baraja, grupo, tipos, carta }) {
  // A mano en vez de con URLSearchParams: sus claves de baraja llevan ":" y
  // acabarían como "%3A", que convierte un enlace legible en un jeroglífico.
  const partes = [];
  // La pantalla de mazos de impresión sustituye a todo lo demás: no se está
  // viendo una baraja mientras se monta un mazo.
  if (liga) return "liga=" + liga;
  if (partidas) return "partidas=" + partidas;
  if (equipos) return "equipos=1";
  if (imprimir) return "imprimir=" + imprimir;
  if (baraja) partes.push("baraja=" + baraja);
  // El grupo es estado de la portada: con una baraja abierta no pinta nada.
  if (!baraja && grupo) partes.push("grupo=" + grupo);
  if (baraja && tipos && tipos.length) partes.push("tipos=" + tipos.join(","));
  if (baraja && carta) partes.push("carta=" + carta);
  return partes.join("&");
}

export function escribirHash(estado) {
  const nuevo = componerHash(estado);
  if (nuevo === (window.location.hash || "").replace(/^#/, "")) return;
  const { pathname, search } = window.location;
  window.history.replaceState(null, "", pathname + search + (nuevo ? "#" + nuevo : ""));
}
