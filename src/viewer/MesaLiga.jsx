// La mesa de una partida de liga (`#partidas=liga:<id>`): la misma pantalla
// que una partida libre, pero con su estado en Appwrite.
//
// - La fila compartida (`partidas`) dice con qué facción y banda juega cada
//   lado y en qué punto de inflexión van (`turno`). Solo se escribe por la
//   Function `partidas` (`accionLiga`): aquí, `turno` y `cerrar`.
// - La mesa de este jugador (operativos en juego, cartas, auxiliares,
//   marcadores, PM y PV) va en su fila de `partida_estados`, que solo él puede
//   escribir mientras la partida está en curso. Se guarda sola, con un
//   pequeño retraso para no escribir a cada toque.
//
// La mesa del rival se ve en vivo (solo lectura): su fila de estado la
// pueden leer los dos jugadores (y los masters), y Realtime avisa de cada
// cambio en ella y en la fila compartida (`suscribirPartida`). Si el rival
// pasa de punto de inflexión, un aviso ofrece preparar los operativos propios
// en vez de hacerlo a sus espaldas. Por si Realtime se cae, se relee cada
// `CADA_CUANTO_LEER`.
//
// Si al abrir no se ven las dos filas de estado (filas de antes de los
// permisos por fila, o una creación que falló), se pide a la Function que
// las prepare (`prepararMesaLiga`) y se vuelve a leer.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  accionLiga, guardarEstadoJugador, listarEstadosPartida, listarJugadores, obtenerPartidaLiga, prepararMesaLiga,
  suscribirPartida,
} from "../appwrite.js";
import { leerEstado } from "../data/liga.js";
import {
  crearPartida, estadoDeMesa, faccionDeLado, ladoEnLiga, mesaDeEstado, nuevaRonda, resolverPartida, rondaDeLiga,
} from "../data/partidas.js";
import ModoPartida from "./ModoPartida.jsx";
import { MontarPartida } from "./Partidas.jsx";

const RETRASO_GUARDADO = 800;
const CADA_CUANTO_LEER = 60000;
const otroLado = (lado) => (lado === "a" ? "b" : "a");

export default function MesaLiga({ usuario, barajas, partidaId, onSalir, onLiga, cabecera }) {
  const [carga, setCarga] = useState({ estado: "cargando" });
  const [partida, setPartida] = useState(null); // fila compartida
  const [mesa, setMesa] = useState(null);
  const [filaRival, setFilaRival] = useState(null);
  const [guardado, setGuardado] = useState({ estado: "guardado", texto: "Guardado" });
  const [ocupado, setOcupado] = useState(false);
  const pendiente = useRef(null); // { timer, mesa }
  const ladoRef = useRef(null);
  const lado = partida ? ladoEnLiga(partida, usuario.$id) : null;

  const cargar = useCallback(async () => {
    setCarga({ estado: "cargando" });
    try {
      const [fila, leidas, jugadores] = await Promise.all([
        obtenerPartidaLiga(partidaId), listarEstadosPartida(partidaId), listarJugadores(),
      ]);
      const miLado = ladoEnLiga(fila, usuario.$id);
      let estados = leidas;
      if (miLado && fila.estado !== "pendiente" && estados.length < 2) {
        await prepararMesaLiga(partidaId).catch(() => {});
        estados = await listarEstadosPartida(partidaId);
      }
      const nombreDe = (id) => jugadores.find((j) => j.$id === id)?.nombre || "Rival";
      const nombres = { a: nombreDe(fila.jugadorA), b: nombreDe(fila.jugadorB) };
      const nombre = `${nombres.a} vs ${nombres.b}`;
      const mia = estados.find((e) => e.lado === miLado);
      ladoRef.current = miLado;
      setPartida({ ...fila, nombre, nombres });
      setFilaRival(estados.find((e) => e.lado === otroLado(miLado)) || null);
      setMesa(miLado ? mesaDeEstado(leerEstado(mia), fila, miLado, nombre) : null);
      setCarga({ estado: "listo", tieneFila: Boolean(mia) });
    } catch (error) {
      setCarga({ estado: "error", error: error?.code === 404 ? "Esa partida no existe." : error.message || "No se pudo cargar la partida." });
    }
  }, [partidaId, usuario.$id]);

  useEffect(() => { cargar(); }, [cargar]);

  // --- Guardado de la mesa en la fila propia ------------------------------

  const escribir = useCallback(async (m) => {
    setGuardado({ estado: "guardando", texto: "Guardando…" });
    try {
      await guardarEstadoJugador(partidaId, ladoRef.current, estadoDeMesa(m));
      setGuardado({ estado: "guardado", texto: "Guardado" });
    } catch (error) {
      // Cerrada o cancelada, la Function retira el permiso de la fila.
      setGuardado({ estado: "error", texto: "Sin guardar", detalle: error.message });
    }
  }, [partidaId]);

  const programar = useCallback((m) => {
    clearTimeout(pendiente.current?.timer);
    setGuardado({ estado: "guardando", texto: "Cambios…" });
    pendiente.current = { mesa: m, timer: setTimeout(() => { pendiente.current = null; escribir(m); }, RETRASO_GUARDADO) };
  }, [escribir]);

  /** Escribe ya lo que esté por guardar (al salir o antes de cerrar). */
  const vaciar = useCallback(async () => {
    const p = pendiente.current;
    if (!p) return;
    clearTimeout(p.timer);
    pendiente.current = null;
    await escribir(p.mesa);
  }, [escribir]);

  useEffect(() => () => { const p = pendiente.current; if (p) { clearTimeout(p.timer); escribir(p.mesa); } }, [escribir]);

  const cambiar = useCallback((fn) => {
    setMesa((previa) => {
      const nueva = fn(previa);
      programar(nueva);
      return nueva;
    });
  }, [programar]);

  // --- En vivo: la fila compartida y la mesa del rival -------------------

  const conNombres = (fila) => (p) => ({ ...fila, nombre: p?.nombre, nombres: p?.nombres });

  useEffect(() => {
    if (carga.estado !== "listo") return undefined;
    const dejar = suscribirPartida(partidaId, (tabla, fila) => {
      if (tabla === "partidas") setPartida(conNombres(fila));
      else if (fila.lado && fila.lado !== ladoRef.current) setFilaRival(fila);
    });
    const id = setInterval(() => {
      obtenerPartidaLiga(partidaId).then((fila) => setPartida(conNombres(fila))).catch(() => {});
      listarEstadosPartida(partidaId)
        .then((filas) => { const f = filas.find((e) => e.lado !== ladoRef.current); if (f) setFilaRival(f); })
        .catch(() => {});
    }, CADA_CUANTO_LEER);
    return () => { dejar(); clearInterval(id); };
  }, [carga.estado, partidaId]);

  const rival = useMemo(() => {
    if (!partida || !lado || !filaRival) return null;
    const suLado = otroLado(lado);
    const nombre = partida.nombres?.[suLado] || "Rival";
    const suMesa = mesaDeEstado(leerEstado(filaRival), partida, suLado, nombre);
    return {
      nombre,
      mesa: suMesa,
      resuelta: suMesa ? resolverPartida(suMesa, barajas) : null,
      actualizado: filaRival.actualizado || filaRival.$updatedAt,
    };
  }, [partida, lado, filaRival, barajas]);

  async function nuevoPuntoDeInflexion() {
    setOcupado(true);
    try {
      const fresca = await obtenerPartidaLiga(partidaId);
      const { mesa: siguiente, turno } = rondaDeLiga(mesa, fresca.turno || 1);
      const fila = turno ? await accionLiga("turno", { partidaId, turno }) : fresca;
      setPartida(conNombres(fila));
      cambiar(() => siguiente);
    } catch (error) {
      setGuardado({ estado: "error", texto: "Sin cambiar de punto", detalle: error.message });
    } finally {
      setOcupado(false);
    }
  }

  const resuelta = useMemo(() => (mesa ? resolverPartida(mesa, barajas) : null), [mesa, barajas]);

  // --- Pantallas ---------------------------------------------------------

  const enCabecera = (contenido) => (
    <div className="portada">
      {cabecera}
      <div className="portada-cuerpo">{contenido}</div>
    </div>
  );

  if (carga.estado === "cargando") return enCabecera(<p className="tenue" role="status">Cargando la partida…</p>);
  if (carga.estado === "error") {
    return enCabecera(
      <p className="aviso-filtro" role="alert">
        {carga.error} <button className="btn btn-mini" onClick={cargar}>Reintentar</button>{" "}
        <button className="btn btn-mini" onClick={onSalir}>Volver</button>
      </p>
    );
  }
  if (!lado) return enCabecera(<p className="aviso-filtro" role="alert">No juegas esta partida. <button className="btn btn-mini" onClick={onLiga}>Ver la liga</button></p>);
  if (partida.estado !== "en_curso") {
    const motivo = {
      pendiente: "Todavía no ha empezado: elegid facción y empezadla desde la liga.",
      cerrada: `Ya está cerrada (${partida.puntosA ?? 0} – ${partida.puntosB ?? 0}).`,
      cancelada: "Está cancelada.",
    }[partida.estado];
    return enCabecera(<p className="parrafo">{partida.nombre}: {motivo} <button className="btn btn-mini" onClick={onLiga}>Ir a la liga</button></p>);
  }
  if (!carga.tieneFila) {
    return enCabecera(
      <p className="aviso-filtro" role="alert">
        Falta tu fila de estado de esta partida (la crea la liga al empezarla). <button className="btn btn-mini" onClick={cargar}>Reintentar</button>
      </p>
    );
  }

  if (!mesa) {
    const { faccion, bandaId } = faccionDeLado(partida, lado);
    return enCabecera(
      <MontarPartida
        usuario={usuario}
        barajas={barajas}
        fijo={{ titulo: `${partida.nombre} · tu mesa`, nombre: partida.nombre, faccion, bandaId }}
        ocupado={ocupado}
        onCancelar={onSalir}
        onCrear={async (datos) => {
          setOcupado(true);
          try {
            const nueva = { ...crearPartida(datos), id: partida.$id, ronda: partida.turno || 1 };
            await guardarEstadoJugador(partida.$id, lado, estadoDeMesa(nueva));
            setMesa(nueva);
          } finally {
            setOcupado(false);
          }
        }}
      />
    );
  }

  const turnoServidor = partida.turno || 1;
  const aviso = turnoServidor > mesa.ronda && (
    <p className="aviso-filtro mp-aviso-ronda" role="status">
      La partida va por el punto de inflexión {turnoServidor}.
      <button className="btn btn-mini btn-primario" onClick={() => cambiar((m) => ({ ...nuevaRonda(m), ronda: turnoServidor }))}>
        Preparar mis operativos
      </button>
    </p>
  );

  return (
    <ModoPartida
      key={partida.$id}
      partida={mesa}
      resuelta={resuelta}
      onCambiar={cambiar}
      onNuevaRonda={() => !ocupado && nuevoPuntoDeInflexion()}
      guardado={guardado}
      aviso={aviso}
      rival={rival}
      onSalir={async () => { await vaciar(); onSalir(); }}
      fin={{
        etiqueta: "Cerrar partida",
        render: (cancelar) => (
          <CerrarPartida
            partida={partida}
            lado={lado}
            misPv={mesa.pv}
            onCancelar={cancelar}
            onCerrar={async (puntos) => {
              await vaciar();
              await accionLiga("cerrar", { partidaId, ...puntos });
              onLiga();
            }}
          />
        ),
      }}
    />
  );
}

/**
 * El resultado para la clasificación. Los PV de cada lado salen de la mesa de
 * cada jugador (la del rival, de su fila de estado), pero se pueden corregir:
 * lo que vale es lo que se envía aquí, y una partida cerrada ya no cambia.
 */
function CerrarPartida({ partida, lado, misPv, onCancelar, onCerrar }) {
  const rival = lado === "a" ? "b" : "a";
  const [puntos, setPuntos] = useState({ [lado]: String(misPv ?? 0), [rival]: "" });
  const [estado, setEstado] = useState({ ocupado: false, error: "" });
  const { a: nombreA, b: nombreB } = partida.nombres || {};

  useEffect(() => {
    let vivo = true;
    listarEstadosPartida(partida.$id)
      .then((filas) => {
        const pv = leerEstado(filas.find((f) => f.lado === rival)).pv;
        if (vivo && Number.isInteger(pv)) setPuntos((p) => (p[rival] === "" ? { ...p, [rival]: String(pv) } : p));
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, [partida.$id, rival]);

  const valido = (v) => /^\d{1,3}$/.test(v);
  async function enviar(e) {
    e.preventDefault();
    setEstado({ ocupado: true, error: "" });
    try {
      await onCerrar({ puntosA: Number(puntos.a), puntosB: Number(puntos.b) });
    } catch (error) {
      setEstado({ ocupado: false, error: error.message });
    }
  }

  return (
    <form onSubmit={enviar}>
      <div className="modal-cabecera"><h2>Cerrar partida</h2></div>
      <p className="parrafo">Una partida cerrada cuenta para la clasificación y ya no se puede cambiar.</p>
      <div className="modal-opciones">
        {["a", "b"].map((l) => (
          <label key={l} className="mp-campo">
            <span>PV de {l === "a" ? nombreA : nombreB}{l === lado ? " (tú)" : ""}</span>
            <input inputMode="numeric" value={puntos[l]} onChange={(e) => setPuntos({ ...puntos, [l]: e.target.value.trim() })} />
          </label>
        ))}
      </div>
      {estado.error && <p className="aviso-filtro" role="alert">{estado.error}</p>}
      <div className="modal-pie">
        <button type="button" className="btn" disabled={estado.ocupado} onClick={onCancelar}>Seguir jugando</button>
        <button className="btn btn-primario" disabled={estado.ocupado || !valido(puntos.a) || !valido(puntos.b)}>Cerrar con este resultado</button>
      </div>
    </form>
  );
}
