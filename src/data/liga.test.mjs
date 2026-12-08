import { test } from "node:test";
import assert from "node:assert/strict";
import {
  agruparCalendario, aCampoFecha, clasificacion, deCampoFecha, ganador, ligaActiva, puedeGestionar, serializarEstado,
} from "./liga.js";

const cerrada = (a, b, pa, pb, extra = {}) => ({ estado: "cerrada", jugadorA: a, jugadorB: b, puntosA: pa, puntosB: pb, ...extra });

test("la liga activa es la empezada más reciente, y dura hasta la siguiente", () => {
  const ligas = [
    { $id: "l1", inicio: "2026-01-01T00:00:00.000Z" },
    { $id: "l3", inicio: "2027-01-01T00:00:00.000Z" },
    { $id: "l2", inicio: "2026-09-01T00:00:00.000Z" },
  ];
  const activa = ligaActiva(ligas, new Date("2026-12-08"));
  assert.equal(activa.liga.$id, "l2");
  assert.equal(activa.hasta, "2027-01-01T00:00:00.000Z");
  assert.equal(ligaActiva(ligas, new Date("2027-02-01")).hasta, null);
});

test("sin ligas empezadas, la próxima; sin ligas, ninguna", () => {
  assert.equal(ligaActiva([{ $id: "f", inicio: "2030-01-01T00:00:00Z" }], new Date("2026-01-01")).liga.$id, "f");
  assert.equal(ligaActiva([]), null);
});

test("la clasificación ordena por victorias, derrotas y diferencia", () => {
  const tabla = clasificacion([
    cerrada("ana", "beto", 12, 8),
    cerrada("beto", "carla", 10, 10),
    cerrada("carla", "ana", 15, 3),
    cerrada("dani", "beto", 9, 2),
    { estado: "pendiente", jugadorA: "ana", jugadorB: "dani" },
  ], (id) => id.toUpperCase());
  assert.deepEqual(tabla.map((f) => f.id), ["carla", "dani", "ana", "beto"]);
  const carla = tabla[0];
  assert.deepEqual([carla.jugadas, carla.victorias, carla.empates, carla.derrotas, carla.diferencia], [2, 1, 1, 0, 12]);
  assert.equal(carla.nombre, "CARLA");
});

test("un lado anonimizado no aparece en la tabla, pero el rival conserva su resultado", () => {
  const tabla = clasificacion([cerrada("eliminado", "ana", 4, 11)]);
  assert.deepEqual(tabla.map((f) => [f.id, f.victorias]), [["ana", 1]]);
});

test("ganador y permisos de pantalla", () => {
  assert.equal(ganador(cerrada("a", "b", 3, 3)), "empate");
  assert.equal(ganador({ estado: "en_curso" }), null);
  const p = { jugadorA: "ana", jugadorB: "beto" };
  assert.ok(puedeGestionar(p, { $id: "ana", labels: [] }));
  assert.ok(puedeGestionar(p, { $id: "x", labels: ["master"] }));
  assert.ok(!puedeGestionar(p, { $id: "x", labels: ["aceptado"] }));
});

test("el calendario separa en curso, pendientes y jugadas", () => {
  const g = agruparCalendario([
    { $id: "1", estado: "pendiente", fecha: "2026-12-20T10:00:00Z" },
    { $id: "2", estado: "pendiente", fecha: "2026-12-10T10:00:00Z" },
    { $id: "3", estado: "en_curso", fecha: "2026-12-08T10:00:00Z" },
    { $id: "4", estado: "cerrada", fecha: "2026-12-01T10:00:00Z" },
    { $id: "5", estado: "cancelada", fecha: "2026-12-05T10:00:00Z" },
  ]);
  assert.deepEqual(g.enCurso.map((p) => p.$id), ["3"]);
  assert.deepEqual(g.pendientes.map((p) => p.$id), ["2", "1"]);
  assert.deepEqual(g.jugadas.map((p) => p.$id), ["5", "4"]);
});

test("la fecha del formulario va y vuelve sin perder la hora local", () => {
  const campo = aCampoFecha("2026-12-12T17:30:00.000Z");
  assert.match(campo, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  assert.equal(deCampoFecha(campo), "2026-12-12T17:30:00.000Z");
  assert.equal(deCampoFecha("nada"), null);
});

test("el estado de un jugador tiene un tope de tamaño", () => {
  assert.equal(serializarEstado({ turno: 2 }), '{"turno":2}');
  assert.throws(() => serializarEstado({ x: "a".repeat(70000) }));
});
