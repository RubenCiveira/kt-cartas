import assert from "node:assert/strict";
import { test } from "node:test";
import { conDerivados, estadoInicial, fichasDeFaccion, marcasCortas, MARCADORES } from "./marcadores.js";
import { alternarFicha, cartasDeApoyo, crearPartida, enJuegoPorDefecto, estadoDe, estadoDeMesa, ladoEnLiga, marcar, mesaDeEstado, nuevaRonda, resolverPartida, rondaDeLiga } from "./partidas.js";

const operadores = [
  { id: "a", cartaId: "c0", titulo: "SUPERIORA", nombre: "Adelheid" },
  { id: "b", cartaId: "c1", titulo: "MILITANTE", nombre: "Benedetta" },
];
const base = () => crearPartida({ nombre: " Prueba ", faccion: "f:nov", operadores, cartas: ["c5", "c5"], auxiliares: ["f:nov", "r:universal"] });

test("crea la partida con el estado inicial de cada operativo y sin duplicados", () => {
  const p = base();
  assert.equal(p.nombre, "Prueba");
  assert.equal(p.ronda, 1);
  assert.deepEqual(p.cartas, ["c5"]);
  assert.deepEqual(p.auxiliares, ["r:universal"], "su propia baraja no es auxiliar");
  assert.deepEqual(p.estados.a, estadoInicial());
});

test("rechaza partidas sin operativos o con ids repetidos", () => {
  assert.throws(() => crearPartida({ nombre: "x", faccion: "f", operadores: [] }));
  assert.throws(() => crearPartida({ nombre: "x", faccion: "f", operadores: [operadores[0], operadores[0]] }));
});

test("las heridas se topan en el máximo y derivan herido e incapacitado", () => {
  let p = marcar(base(), "a", "heridas", 99, 9);
  assert.equal(estadoDe(p, "a").heridas, 9);
  assert.equal(conDerivados(estadoDe(p, "a"), 9).incapacitado, true);
  p = marcar(p, "a", "heridas", 5, 9);
  const e = conDerivados(estadoDe(p, "a"), 9);
  assert.equal(e.restantes, 4);
  assert.equal(e.herido, true);
  assert.equal(e.incapacitado, false);
});

test("un nuevo punto de inflexión prepara a todos y limpia el contraataque, pero no la orden ni las heridas", () => {
  let p = marcar(base(), "a", "activacion", "activado");
  p = marcar(p, "a", "contraataque", true);
  p = marcar(p, "a", "orden", "trabarse");
  p = marcar(p, "a", "heridas", 3, 9);
  p = nuevaRonda(p);
  assert.equal(p.ronda, 2);
  const e = estadoDe(p, "a");
  assert.equal(e.activacion, "preparado");
  assert.equal(e.contraataque, false);
  assert.equal(e.orden, "trabarse");
  assert.equal(e.heridas, 3);
});

test("un valor fuera de rango vuelve al defecto o al tope", () => {
  assert.equal(estadoDe(marcar(base(), "a", "orden", "bailar"), "a").orden, "ocultarse");
  assert.equal(estadoDe(marcar(base(), "a", "lpa", -7), "a").lpa, -2);
});

test("las fichas de facción se ponen y se quitan", () => {
  const p = alternarFicha(base(), "b", "Punto de fe");
  assert.deepEqual(estadoDe(p, "b").fichas, ["Punto de fe"]);
  assert.deepEqual(estadoDe(alternarFicha(p, "b", "Punto de fe"), "b").fichas, []);
});

test("fichas de facción únicas por nombre; los números del mazo universal no cuentan", () => {
  assert.deepEqual(fichasDeFaccion({ lista: [{ nombre: "Fe", imagen: "x" }, { nombre: "Fe", imagen: "x" }] }), [
    { id: "Fe", label: "Fe", imagen: "x", texto: "" },
  ]);
  assert.deepEqual(fichasDeFaccion({ lista: Array.from({ length: 40 }, (_, i) => ({ nombre: String(i) })) }), []);
});

test("marcas cortas del naipe", () => {
  const e = conDerivados({ ...estadoInicial(), orden: "trabarse", ofuscado: true, lpa: -1, heridas: 6 }, 9);
  assert.deepEqual(marcasCortas(e).map((m) => m.texto), ["T", "H", "Of", "LPA-1"]);
});

test("cada marcador declara un tipo conocido", () => {
  const tipos = new Set(["exclusivo", "alternar", "contador", "heridas", "derivado"]);
  for (const m of MARCADORES) assert.ok(tipos.has(m.tipo), m.id);
});

test("apoyo: agrupa por tipo, deja fuera fichas de datos y continuaciones, y el equipo no entra por defecto", () => {
  const cartas = [
    { id: "c0", tipo: "datacard", titulo: "SUPERIORA" },
    { id: "c1", tipo: "datacard", titulo: "SUPERIORA", continuacion: true },
    { id: "c2", tipo: "equipo", titulo: "Granadas" },
    { id: "c3", tipo: "ploy_fuego", titulo: "Martirio" },
  ];
  assert.deepEqual(cartasDeApoyo(cartas).map((g) => g.tipo), ["equipo", "ploy_fuego"]);
  assert.deepEqual(cartas.filter(enJuegoPorDefecto).map((c) => c.id), ["c3"]);
});

test("resuelve referencias y avisa de los operativos cuya carta ya no existe", () => {
  const barajas = [
    { clave: "f:nov", cartas: [{ id: "c0", tipo: "datacard", titulo: "SUPERIORA" }, { id: "c9", tipo: "datacard", titulo: "SUPERIORA", continuacion: true }, { id: "c5", tipo: "equipo", titulo: "Granadas" }] },
    { clave: "r:universal", cartas: [] },
  ];
  const r = resolverPartida(base(), barajas);
  assert.equal(r.operadores[0].datos.length, 2);
  assert.deepEqual(r.faltan, ["Benedetta"]);
  assert.deepEqual(r.apoyo.map((c) => c.id), ["c5"]);
  assert.equal(r.auxiliares.length, 1);
});

const liga = { $id: "p1", jugadorA: "u1", jugadorB: "u2", faccionA: "f:nov", faccionB: "f:ork", bandaA: "b1", bandaB: "", turno: 2 };

test("liga: el lado sale de los jugadores de la fila", () => {
  assert.equal(ladoEnLiga(liga, "u1"), "a");
  assert.equal(ladoEnLiga(liga, "u2"), "b");
  assert.equal(ladoEnLiga(liga, "u3"), null);
});

test("liga: una fila recién creada ({}) pide montar la mesa", () => {
  assert.equal(mesaDeEstado({}, liga, "a", "x"), null);
});

test("liga: la mesa sobrevive al viaje de ida y vuelta por la fila de estado", () => {
  const mesa = { ...marcar(base(), "a", "heridas", 2, 9), pv: 5, bandaId: "b1" };
  const json = JSON.parse(JSON.stringify(estadoDeMesa(mesa)));
  assert.equal(json.nombre, undefined, "el nombre y la facción viven en la fila compartida");
  const vuelta = mesaDeEstado(json, liga, "a", "Ulf vs Grok");
  assert.equal(vuelta.faccion, "f:nov");
  assert.equal(vuelta.id, "p1");
  assert.equal(vuelta.pv, 5);
  assert.deepEqual(vuelta.estados, mesa.estados);
});

test("liga: pasar de punto de inflexión no suma dos veces si el rival ya lo pasó", () => {
  const mesa = marcar({ ...base(), ronda: 2 }, "a", "activacion", "activado");
  const propio = rondaDeLiga(mesa, 2);
  assert.equal(propio.turno, 3);
  assert.equal(propio.mesa.ronda, 3);
  const rival = rondaDeLiga(mesa, 3);
  assert.equal(rival.turno, null);
  assert.equal(rival.mesa.ronda, 3);
  assert.equal(estadoDe(rival.mesa, "a").activacion, "preparado");
});
