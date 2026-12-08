// Sección «Liga»: el calendario compartido de partidas, la clasificación de la
// liga activa y los torneos. Lo ven todos los usuarios aceptados; para jugar
// hay que apuntarse con un nombre de jugador (que ven los demás).
//
// Pestañas, en el hash (`#liga=…`): `calendario`, `clasificacion`, `torneos`,
// `torneo:<id>` y, para masters, `ligas`.
//
// Las partidas no se escriben desde aquí: cada botón llama a una acción de la
// Function `partidas` (`accionLiga`), que es quien decide si se puede. La
// pantalla solo esconde lo que no toca (`puedeGestionar`).

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  accionLiga, borrarLiga, borrarTorneo, crearLiga, crearTorneo, listarBandas, listarCalendario, listarCerradasEntre,
  listarEstadosPartida, listarJugadores, listarLigas, listarPartidasDeTorneo, listarTorneos,
} from "../appwrite.js";
import { useIconoBarajaUrl } from "../assets.js";
import { normalizarBanda } from "../data/bandas.js";
import {
  aCampoFecha, agruparCalendario, clasificacion, deCampoFecha, diaLegible, ESTADOS_PARTIDA, esMaster, fechaLegible,
  ganador, JUGADOR_ELIMINADO, juegaEn, leerEstado, ligaActiva, periodoDe, puedeGestionar,
} from "../data/liga.js";
import CabeceraPrincipal from "./CabeceraPrincipal.jsx";

const PESTANAS = [
  { id: "calendario", nombre: "Calendario" },
  { id: "clasificacion", nombre: "Clasificación" },
  { id: "torneos", nombre: "Torneos" },
];

const mensajeDe = (error) =>
  error?.code === 404
    ? "Las tablas de la liga aún no están publicadas en Appwrite."
    : error?.message || "No se pudo cargar la liga.";

export default function Liga({
  usuario, barajas, vista, onVista, onBarajas, onOperadores, onPartidas, onMazosImpresion, mazosImpresion,
  avatarUrl, onLogout,
}) {
  const master = esMaster(usuario);
  const [datos, setDatos] = useState({ estado: "cargando" });

  const cargar = useCallback(async () => {
    setDatos((d) => ({ ...d, estado: d.estado === "listo" ? "listo" : "cargando", error: null }));
    try {
      const [jugadores, ligas, torneos, partidas] = await Promise.all([
        listarJugadores(), listarLigas(), listarTorneos(), listarCalendario(),
      ]);
      setDatos({ estado: "listo", jugadores, ligas, torneos, partidas });
    } catch (error) {
      setDatos({ estado: "error", error: mensajeDe(error) });
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const nombreDe = useMemo(() => {
    const mapa = new Map((datos.jugadores || []).map((j) => [j.$id, j.nombre]));
    return (id) => (id === JUGADOR_ELIMINADO ? "Cuenta eliminada" : mapa.get(id) || "Jugador retirado");
  }, [datos.jugadores]);
  const barajaDe = useCallback((clave) => barajas.find((b) => b.clave === clave) || null, [barajas]);

  /** Sustituye (o añade) una partida en el calendario tras una acción. */
  const alGuardar = useCallback((fila) => {
    if (!fila) return;
    setDatos((d) => ({ ...d, partidas: [fila, ...(d.partidas || []).filter((p) => p.$id !== fila.$id)] }));
  }, []);

  const perfil = (datos.jugadores || []).find((j) => j.$id === usuario.$id) || null;
  const [pestana, torneoId] = (vista || "calendario").split(":");
  const visibles = [...PESTANAS, ...(master ? [{ id: "ligas", nombre: "Ligas" }] : [])];
  const ctx = { usuario, master, perfil, barajas, barajaDe, nombreDe, alGuardar, datos };

  return (
    <div className="portada">
      <style>{estilosLiga}</style>
      <CabeceraPrincipal
        seccion="liga"
        onBarajas={onBarajas}
        onOperadores={onOperadores}
        onPartidas={onPartidas}
        onMazosImpresion={onMazosImpresion}
        mazosImpresion={mazosImpresion}
        usuario={usuario}
        avatarUrl={avatarUrl}
        onLogout={onLogout}
      />
      <div className="portada-cuerpo">
        <nav className="chips liga-pestanas" aria-label="Liga">
          {visibles.map((p) => (
            <button
              key={p.id}
              className={"chip" + (pestana === p.id || (p.id === "torneos" && pestana === "torneo") ? " activa" : "")}
              onClick={() => onVista(p.id)}
            >
              {p.nombre}
            </button>
          ))}
        </nav>

        {datos.estado === "cargando" && <p className="tenue">Cargando la liga…</p>}
        {datos.estado === "error" && (
          <p className="aviso-filtro" role="alert">
            {datos.error} <button className="btn btn-mini" onClick={cargar}>Reintentar</button>
          </p>
        )}
        {datos.estado === "listo" && (
          <>
            <Perfil usuario={usuario} perfil={perfil} onCambio={cargar} />
            {pestana === "calendario" && <Calendario {...ctx} />}
            {pestana === "clasificacion" && <Clasificacion {...ctx} />}
            {pestana === "torneos" && <Torneos {...ctx} onAbrir={(id) => onVista("torneo:" + id)} onCambio={cargar} />}
            {pestana === "torneo" && (
              <DetalleTorneo {...ctx} onCambio={cargar} torneo={datos.torneos.find((t) => t.$id === torneoId)} onVolver={() => onVista("torneos")} />
            )}
            {pestana === "ligas" && master && <Ligas {...ctx} onCambio={cargar} />}
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Perfil de jugador

function Perfil({ usuario, perfil, onCambio }) {
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState(perfil?.nombre || usuario.name || "");
  const [estado, setEstado] = useState({ ocupado: false, error: "" });

  const enviar = async (accion, datos) => {
    setEstado({ ocupado: true, error: "" });
    try {
      await accionLiga(accion, datos);
      setEditando(false);
      setEstado({ ocupado: false, error: "" });
      onCambio();
    } catch (error) {
      setEstado({ ocupado: false, error: error.message });
    }
  };

  if (perfil && !editando) {
    return (
      <p className="tenue liga-perfil">
        Juegas como <strong>{perfil.nombre}</strong>.{" "}
        <button className="enlace" onClick={() => { setNombre(perfil.nombre); setEditando(true); }}>Cambiar nombre</button>
      </p>
    );
  }

  return (
    <form className="panel liga-apuntarse" onSubmit={(e) => { e.preventDefault(); enviar("perfil", { nombre }); }}>
      {!perfil && (
        <p className="parrafo">
          Para que te puedan proponer partidas, apúntate con un nombre de jugador. Ese nombre, tus partidas y tus
          resultados los verán los demás usuarios de la app.
        </p>
      )}
      <label>
        Nombre de jugador
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} required />
      </label>
      <div className="liga-acciones">
        <button className="btn btn-primario" disabled={estado.ocupado || !nombre.trim()}>
          {perfil ? "Guardar" : "Apuntarme"}
        </button>
        {perfil && <button type="button" className="btn" onClick={() => setEditando(false)}>Cancelar</button>}
        {perfil && (
          <button
            type="button"
            className="btn btn-peligro"
            disabled={estado.ocupado}
            onClick={() => window.confirm("Dejarás de aparecer como rival. Tus partidas jugadas se conservan. ¿Seguir?") && enviar("baja")}
          >
            Darme de baja
          </button>
        )}
      </div>
      {estado.error && <p className="error">{estado.error}</p>}
    </form>
  );
}

// ---------------------------------------------------------------------------
// Calendario

function Calendario(ctx) {
  const { datos, usuario, perfil, master } = ctx;
  const [soloMias, setSoloMias] = useState(false);
  const [abierta, setAbierta] = useState(null);
  const [nueva, setNueva] = useState(false);

  const partidas = soloMias ? datos.partidas.filter((p) => juegaEn(p, usuario.$id)) : datos.partidas;
  const grupos = agruparCalendario(partidas);
  const partida = datos.partidas.find((p) => p.$id === abierta);

  return (
    <>
      <div className="portada-grupo-titulo">
        <h2>Calendario</h2>
        <label className="check-linea">
          <input type="checkbox" checked={soloMias} onChange={(e) => setSoloMias(e.target.checked)} /> Solo las mías
        </label>
        {(perfil || master) && <button className="btn btn-primario" onClick={() => setNueva(true)}>Nueva partida</button>}
      </div>
      <ListaPartidas titulo="En curso" partidas={grupos.enCurso} ctx={ctx} onAbrir={setAbierta} />
      <ListaPartidas titulo="Próximas" partidas={grupos.pendientes} ctx={ctx} onAbrir={setAbierta} vacio="No hay partidas programadas." />
      <ListaPartidas titulo="Jugadas recientemente" partidas={grupos.jugadas} ctx={ctx} onAbrir={setAbierta} />
      {partida && <DialogoPartida partida={partida} ctx={ctx} onCerrar={() => setAbierta(null)} />}
      {nueva && <DialogoNuevaPartida ctx={ctx} onCerrar={() => setNueva(false)} />}
    </>
  );
}

function ListaPartidas({ titulo, partidas, ctx, onAbrir, vacio }) {
  if (!partidas.length && !vacio) return null;
  return (
    <section className="liga-bloque">
      <h3 className="liga-subtitulo">{titulo}</h3>
      {!partidas.length && <p className="tenue">{vacio}</p>}
      <ul className="liga-partidas">
        {partidas.map((p) => (
          <li key={p.$id}><FilaPartida partida={p} ctx={ctx} onAbrir={() => onAbrir(p.$id)} /></li>
        ))}
      </ul>
    </section>
  );
}

function FilaPartida({ partida, ctx, onAbrir }) {
  const { nombreDe, barajaDe, usuario, datos } = ctx;
  const g = ganador(partida);
  const torneo = partida.torneoId && datos.torneos.find((t) => t.$id === partida.torneoId);
  const lado = (id, faccion, puntos, gana) => (
    <span className={"liga-lado" + (gana ? " gana" : "") + (id === usuario.$id ? " yo" : "")}>
      <IconoFaccion baraja={barajaDe(faccion)} />
      <span>
        <strong>{nombreDe(id)}</strong>
        <span className="tenue liga-faccion">{barajaDe(faccion)?.nombre || (faccion ? faccion : "sin facción")}</span>
      </span>
      {partida.estado === "cerrada" && <span className="liga-puntos">{puntos}</span>}
    </span>
  );
  return (
    <button type="button" className="liga-partida" onClick={onAbrir}>
      <span className="liga-cuando">
        <span>{fechaLegible(partida.fecha)}</span>
        {partida.lugar && <span className="tenue">{partida.lugar}</span>}
        {torneo && <span className="liga-etiqueta">{torneo.nombre}</span>}
      </span>
      {lado(partida.jugadorA, partida.faccionA, partida.puntosA, g === "a")}
      <span className="liga-vs">vs</span>
      {lado(partida.jugadorB, partida.faccionB, partida.puntosB, g === "b")}
      <span className={"liga-estado " + partida.estado}>
        {ESTADOS_PARTIDA[partida.estado] || partida.estado}
        {partida.estado === "en_curso" && ` · turno ${partida.turno}`}
        {g === "empate" && " · empate"}
      </span>
    </button>
  );
}

function IconoFaccion({ baraja }) {
  const url = useIconoBarajaUrl(baraja?.icono);
  return <span className="liga-icono">{baraja && <img src={url} alt="" />}</span>;
}

// ---------------------------------------------------------------------------
// Una partida: elegir facción, empezar, turno, cerrar, cancelar

function useAccion(alGuardar) {
  const [estado, setEstado] = useState({ ocupado: false, error: "" });
  const ejecutar = async (accion, datos) => {
    setEstado({ ocupado: true, error: "" });
    try {
      const fila = await accionLiga(accion, datos);
      alGuardar(fila);
      setEstado({ ocupado: false, error: "" });
      return fila;
    } catch (error) {
      setEstado({ ocupado: false, error: error.message });
      return null;
    }
  };
  return [estado, ejecutar];
}

function DialogoPartida({ partida, ctx, onCerrar }) {
  const { usuario, master, nombreDe, barajaDe, alGuardar, datos } = ctx;
  const id = useId();
  const [estado, ejecutar] = useAccion(alGuardar);
  const gestiona = puedeGestionar(partida, usuario);
  const miLado = partida.jugadorA === usuario.$id ? "a" : partida.jugadorB === usuario.$id ? "b" : null;
  const accion = (nombre, extra = {}) => ejecutar(nombre, { partidaId: partida.$id, ...extra });
  const torneo = partida.torneoId && datos.torneos.find((t) => t.$id === partida.torneoId);

  return (
    <div className="modal-fondo" onClick={() => !estado.ocupado && onCerrar()}>
      <div className="modal ancho" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-cabecera">
          <h2 id={`${id}-t`}>{nombreDe(partida.jugadorA)} vs {nombreDe(partida.jugadorB)}</h2>
          <button className="btn btn-mini" disabled={estado.ocupado} onClick={onCerrar}>Cerrar</button>
        </div>
        <p className="tenue">
          {fechaLegible(partida.fecha)}{partida.lugar && ` · ${partida.lugar}`}{torneo && ` · ${torneo.nombre}`}
          {" · "}<strong>{ESTADOS_PARTIDA[partida.estado]}</strong>
          {partida.estado === "en_curso" && ` · turno ${partida.turno}`}
        </p>

        <div className="liga-dos">
          {["a", "b"].map((lado) => {
            const jugador = lado === "a" ? partida.jugadorA : partida.jugadorB;
            const faccion = lado === "a" ? partida.faccionA : partida.faccionB;
            const puedeElegir = partida.estado === "pendiente" && (lado === miLado || master);
            return (
              <div key={lado} className="panel liga-jugador">
                <strong>{nombreDe(jugador)}</strong>
                {puedeElegir ? (
                  <ElegirFaccion
                    ctx={ctx}
                    propio={lado === miLado}
                    faccion={faccion}
                    banda={lado === "a" ? partida.bandaA : partida.bandaB}
                    ocupado={estado.ocupado}
                    onElegir={(f, bandaId) => accion("faccion", { faccion: f, bandaId, lado })}
                  />
                ) : (
                  <span className="liga-faccion-fija">
                    <IconoFaccion baraja={barajaDe(faccion)} /> {barajaDe(faccion)?.nombre || faccion || "Sin facción elegida"}
                  </span>
                )}
                {partida.estado === "cerrada" && <span className="liga-puntos grande">{lado === "a" ? partida.puntosA : partida.puntosB} PV</span>}
              </div>
            );
          })}
        </div>

        {/* Las filas de estado solo las leen los dos jugadores y los masters. */}
        {(miLado || master) && (partida.estado === "en_curso" || partida.estado === "cerrada") && <EstadosOperativos partida={partida} nombreDe={nombreDe} />}
        {miLado && partida.estado === "en_curso" && (
          <p>
            {/* La mesa de juego vive en «Partidas»; guarda en tu fila de `partida_estados`. */}
            <button className="btn btn-primario" onClick={() => { window.location.hash = "partidas=liga:" + partida.$id; }}>
              Abrir mi mesa
            </button>
          </p>
        )}

        {gestiona && partida.estado === "pendiente" && (
          <AccionesPendiente partida={partida} ocupado={estado.ocupado} onAccion={accion} />
        )}
        {gestiona && partida.estado === "en_curso" && (
          <AccionesEnCurso partida={partida} nombreDe={nombreDe} ocupado={estado.ocupado} onAccion={accion} />
        )}
        {estado.error && <p className="error" role="alert">{estado.error}</p>}
      </div>
    </div>
  );
}

/**
 * La facción sale de las barajas de equipo; la banda, opcional, de las bandas
 * propias de esa facción. Un master que elige por otro no ve bandas: son
 * privadas de cada jugador.
 */
function ElegirFaccion({ ctx, propio, faccion, banda, ocupado, onElegir }) {
  const equipos = useMemo(() => ctx.barajas.filter((b) => b.tipo === "equipos"), [ctx.barajas]);
  const [eleccion, setEleccion] = useState(faccion || "");
  const [bandaId, setBandaId] = useState(banda || "");
  const [bandas, setBandas] = useState([]);

  useEffect(() => {
    if (!propio) return undefined;
    let vivo = true;
    listarBandas(ctx.usuario.$id)
      .then((filas) => vivo && setBandas(filas.map(normalizarBanda)))
      .catch(() => vivo && setBandas([]));
    return () => { vivo = false; };
  }, [propio, ctx.usuario.$id]);

  const suyas = bandas.filter((b) => b.faccion === eleccion);
  return (
    <div className="liga-elegir">
      <select value={eleccion} onChange={(e) => { setEleccion(e.target.value); setBandaId(""); }} aria-label="Facción">
        <option value="">Elige facción…</option>
        {equipos.map((b) => <option key={b.clave} value={b.clave}>{b.nombre}</option>)}
      </select>
      {propio && suyas.length > 0 && (
        <select value={bandaId} onChange={(e) => setBandaId(e.target.value)} aria-label="Banda">
          <option value="">Sin banda guardada</option>
          {suyas.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
        </select>
      )}
      <button
        className="btn btn-mini"
        disabled={ocupado || !eleccion || (eleccion === faccion && bandaId === (banda || ""))}
        onClick={() => onElegir(eleccion, bandaId || null)}
      >
        {faccion ? "Cambiar" : "Elegir"}
      </button>
    </div>
  );
}

function AccionesPendiente({ partida, ocupado, onAccion }) {
  const [fecha, setFecha] = useState(aCampoFecha(partida.fecha));
  const [lugar, setLugar] = useState(partida.lugar || "");
  const listas = partida.faccionA && partida.faccionB;
  return (
    <>
      <div className="modal-opciones">
        <label>Fecha y hora<input type="datetime-local" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
        <label>Lugar<input value={lugar} maxLength={160} onChange={(e) => setLugar(e.target.value)} /></label>
      </div>
      <div className="modal-pie">
        <button className="btn btn-peligro" disabled={ocupado} onClick={() => window.confirm("¿Cancelar la partida?") && onAccion("cancelar")}>
          Cancelar partida
        </button>
        <span className="liga-acciones">
          <button
            className="btn"
            disabled={ocupado || !deCampoFecha(fecha) || (deCampoFecha(fecha) === partida.fecha && lugar === (partida.lugar || ""))}
            onClick={() => onAccion("reprogramar", { fecha: deCampoFecha(fecha), lugar })}
          >
            Guardar fecha y lugar
          </button>
          <button className="btn btn-primario" disabled={ocupado || !listas} title={listas ? "" : "Faltan facciones por elegir"} onClick={() => onAccion("empezar")}>
            Empezar partida
          </button>
        </span>
      </div>
    </>
  );
}

function AccionesEnCurso({ partida, nombreDe, ocupado, onAccion }) {
  const [puntos, setPuntos] = useState({ a: "", b: "" });
  const valido = (v) => /^\d{1,3}$/.test(v);
  return (
    <>
      <div className="liga-turno">
        <span>Punto de inflexión</span>
        <button className="btn btn-mini" disabled={ocupado || partida.turno <= 1} onClick={() => onAccion("turno", { turno: partida.turno - 1 })}>−</button>
        <strong>{partida.turno}</strong>
        <button className="btn btn-mini" disabled={ocupado || partida.turno >= 10} onClick={() => onAccion("turno", { turno: partida.turno + 1 })}>+</button>
      </div>
      <form
        className="modal-opciones"
        onSubmit={(e) => {
          e.preventDefault();
          if (window.confirm("Una partida cerrada ya no se puede cambiar. ¿Cerrar con este resultado?")) {
            onAccion("cerrar", { puntosA: Number(puntos.a), puntosB: Number(puntos.b) });
          }
        }}
      >
        <label>Puntos de {nombreDe(partida.jugadorA)}
          <input inputMode="numeric" value={puntos.a} onChange={(e) => setPuntos({ ...puntos, a: e.target.value.trim() })} />
        </label>
        <label>Puntos de {nombreDe(partida.jugadorB)}
          <input inputMode="numeric" value={puntos.b} onChange={(e) => setPuntos({ ...puntos, b: e.target.value.trim() })} />
        </label>
        <div className="modal-pie" style={{ gridColumn: "1 / -1" }}>
          <button type="button" className="btn btn-peligro" disabled={ocupado} onClick={() => window.confirm("¿Cancelar la partida? No contará para la clasificación.") && onAccion("cancelar")}>
            Cancelar partida
          </button>
          <button className="btn btn-primario" disabled={ocupado || !valido(puntos.a) || !valido(puntos.b)}>Cerrar partida</button>
        </div>
      </form>
    </>
  );
}

/** Cuándo guardó cada jugador el estado de sus operativos (lo escribe la mesa de juego). */
function EstadosOperativos({ partida, nombreDe }) {
  const [filas, setFilas] = useState(null);
  useEffect(() => {
    let vivo = true;
    listarEstadosPartida(partida.$id).then((f) => vivo && setFilas(f)).catch(() => vivo && setFilas([]));
    return () => { vivo = false; };
  }, [partida.$id, partida.estado]);
  if (!filas) return null;
  return (
    <ul className="tenue liga-estados">
      {["a", "b"].map((lado) => {
        const fila = filas.find((f) => f.lado === lado);
        const n = Object.keys(leerEstado(fila)).length;
        const quien = nombreDe(lado === "a" ? partida.jugadorA : partida.jugadorB);
        return (
          <li key={lado}>
            Operativos de {quien}: {fila && n ? `guardados ${fechaLegible(fila.actualizado || fila.$updatedAt)}` : "sin estado guardado"}
          </li>
        );
      })}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Nueva partida

function DialogoNuevaPartida({ ctx, onCerrar, torneoId = "" }) {
  const { usuario, master, perfil, datos, alGuardar } = ctx;
  const id = useId();
  const [estado, ejecutar] = useAccion(alGuardar);
  const [jugadorA, setJugadorA] = useState(perfil ? usuario.$id : "");
  const [jugadorB, setJugadorB] = useState("");
  const [fecha, setFecha] = useState(() => aCampoFecha(new Date(Date.now() + 864e5).toISOString()).slice(0, 11) + "18:00");
  const [lugar, setLugar] = useState("");
  const [torneo, setTorneo] = useState(torneoId);
  const rivales = datos.jugadores.filter((j) => j.$id !== jugadorA);
  const listo = jugadorA && jugadorB && jugadorA !== jugadorB && deCampoFecha(fecha);

  const enviar = async (e) => {
    e.preventDefault();
    const fila = await ejecutar("crear", { jugadorA, jugadorB, fecha: deCampoFecha(fecha), lugar, torneoId: torneo || undefined });
    if (fila) onCerrar();
  };

  return (
    <div className="modal-fondo" onClick={() => !estado.ocupado && onCerrar()}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} onClick={(e) => e.stopPropagation()} onSubmit={enviar}>
        <div className="modal-cabecera">
          <h2 id={`${id}-t`}>Nueva partida</h2>
          <button type="button" className="btn btn-mini" onClick={onCerrar}>Cerrar</button>
        </div>
        <div className="modal-opciones">
          <label>Jugador A
            {master ? (
              <select value={jugadorA} onChange={(e) => setJugadorA(e.target.value)} required>
                <option value="">Elige…</option>
                {datos.jugadores.map((j) => <option key={j.$id} value={j.$id}>{j.nombre}</option>)}
              </select>
            ) : (
              <input value={perfil?.nombre || ""} disabled />
            )}
          </label>
          <label>Rival
            <select value={jugadorB} onChange={(e) => setJugadorB(e.target.value)} required>
              <option value="">Elige…</option>
              {rivales.map((j) => <option key={j.$id} value={j.$id}>{j.nombre}</option>)}
            </select>
          </label>
          <label>Fecha y hora<input type="datetime-local" value={fecha} onChange={(e) => setFecha(e.target.value)} required /></label>
          <label>Lugar<input value={lugar} maxLength={160} placeholder="Opcional" onChange={(e) => setLugar(e.target.value)} /></label>
          {master && (
            <label style={{ gridColumn: "1 / -1" }}>Torneo
              <select value={torneo} onChange={(e) => setTorneo(e.target.value)}>
                <option value="">Partida suelta</option>
                {datos.torneos.map((t) => <option key={t.$id} value={t.$id}>{t.nombre}</option>)}
              </select>
            </label>
          )}
        </div>
        {!rivales.length && <p className="tenue">Todavía no hay más jugadores apuntados.</p>}
        {estado.error && <p className="error" role="alert">{estado.error}</p>}
        <div className="modal-pie">
          <span className="tenue">Empieza como pendiente; cada jugador elige su facción antes de empezar.</span>
          <button className="btn btn-primario" disabled={estado.ocupado || !listo}>Crear partida</button>
        </div>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Clasificación

function Clasificacion({ datos, nombreDe, usuario }) {
  const activa = useMemo(() => ligaActiva(datos.ligas), [datos.ligas]);
  const [ligaId, setLigaId] = useState(activa?.liga.$id || "");
  const liga = datos.ligas.find((l) => l.$id === ligaId) || null;
  const periodo = liga ? periodoDe(liga, datos.ligas) : null;
  const [partidas, setPartidas] = useState({ estado: "cargando", lista: [] });

  useEffect(() => {
    if (!periodo) return undefined;
    let vivo = true;
    setPartidas({ estado: "cargando", lista: [] });
    listarCerradasEntre(periodo.desde, periodo.hasta)
      .then((lista) => vivo && setPartidas({ estado: "listo", lista }))
      .catch((error) => vivo && setPartidas({ estado: "error", lista: [], error: mensajeDe(error) }));
    return () => { vivo = false; };
  }, [periodo?.desde, periodo?.hasta]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!datos.ligas.length) {
    return <p className="parrafo">Todavía no hay ninguna liga. Un master puede crearla en la pestaña «Ligas».</p>;
  }

  return (
    <>
      <div className="portada-grupo-titulo">
        <h2>{liga?.nombre || "Clasificación"}</h2>
        <select value={ligaId} onChange={(e) => setLigaId(e.target.value)} aria-label="Liga">
          {datos.ligas.map((l) => (
            <option key={l.$id} value={l.$id}>{l.nombre}{l.$id === activa?.liga.$id ? " (activa)" : ""}</option>
          ))}
        </select>
      </div>
      {periodo && (
        <p className="tenue">
          Desde el {diaLegible(periodo.desde)}{periodo.hasta ? ` hasta el ${diaLegible(periodo.hasta)}` : ""}
          {new Date(periodo.desde) > new Date() && " · aún no ha empezado"}
        </p>
      )}
      {partidas.estado === "cargando" && <p className="tenue">Cargando resultados…</p>}
      {partidas.estado === "error" && <p className="aviso-filtro" role="alert">{partidas.error}</p>}
      {partidas.estado === "listo" && <TablaClasificacion filas={clasificacion(partidas.lista, nombreDe)} yo={usuario.$id} />}
    </>
  );
}

function TablaClasificacion({ filas, yo }) {
  if (!filas.length) return <p className="tenue">Aún no hay partidas cerradas.</p>;
  return (
    <table className="liga-tabla">
      <thead>
        <tr>
          <th>#</th><th className="izq">Jugador</th>
          <th title="Jugadas">PJ</th><th title="Victorias">V</th><th title="Empates">E</th><th title="Derrotas">D</th>
          <th title="Puntos a favor">PF</th><th title="Puntos en contra">PC</th><th title="Diferencia">Dif</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((f, i) => (
          <tr key={f.id} className={f.id === yo ? "yo" : undefined}>
            <td>{i + 1}</td><td className="izq">{f.nombre}</td>
            <td>{f.jugadas}</td><td><strong>{f.victorias}</strong></td><td>{f.empates}</td><td>{f.derrotas}</td>
            <td>{f.favor}</td><td>{f.contra}</td><td>{f.diferencia > 0 ? `+${f.diferencia}` : f.diferencia}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---------------------------------------------------------------------------
// Torneos

function Torneos({ datos, master, onAbrir, onCambio }) {
  const [nuevo, setNuevo] = useState(false);
  return (
    <>
      <div className="portada-grupo-titulo">
        <h2>Torneos</h2>
        {master && <button className="btn btn-primario" onClick={() => setNuevo(true)}>Nuevo torneo</button>}
      </div>
      {!datos.torneos.length && <p className="tenue">No hay torneos.</p>}
      <div className="portada-rejilla">
        {datos.torneos.map((t) => (
          <button key={t.$id} className="portada-baraja" onClick={() => onAbrir(t.$id)}>
            <span className="portada-baraja-texto">
              <strong>{t.nombre}</strong>
              <span className="tenue">{diaLegible(t.inicio)}</span>
              {t.descripcion && <span className="portada-baraja-tipos">{t.descripcion}</span>}
            </span>
          </button>
        ))}
      </div>
      {nuevo && (
        <DialogoFecha
          titulo="Nuevo torneo"
          conDescripcion
          onGuardar={async (d) => { await crearTorneo(d); onCambio(); }}
          onCerrar={() => setNuevo(false)}
        />
      )}
    </>
  );
}

function DetalleTorneo(ctx) {
  const { torneo, master, nombreDe, onVolver, onCambio, datos, usuario } = ctx;
  const [partidas, setPartidas] = useState(null);
  const [abierta, setAbierta] = useState(null);
  const [nueva, setNueva] = useState(false);

  const cargar = useCallback(() => {
    if (!torneo) return;
    listarPartidasDeTorneo(torneo.$id).then(setPartidas).catch(() => setPartidas([]));
  }, [torneo]);
  // Las acciones refrescan el calendario general; aquí se vuelve a pedir el torneo.
  useEffect(() => { cargar(); }, [cargar, datos.partidas]);

  if (!torneo) {
    return <p className="aviso-filtro">Ese torneo no existe. <button className="btn btn-mini" onClick={onVolver}>Ver torneos</button></p>;
  }
  const partida = partidas?.find((p) => p.$id === abierta);
  const tctx = { ...ctx, alGuardar: (fila) => { ctx.alGuardar(fila); cargar(); } };

  return (
    <>
      <div className="portada-grupo-titulo">
        <h2>{torneo.nombre}</h2>
        <button className="btn" onClick={onVolver}>Torneos</button>
        {master && <button className="btn btn-primario" onClick={() => setNueva(true)}>Añadir partida</button>}
        {master && (
          <button
            className="btn btn-peligro"
            onClick={async () => {
              if (!window.confirm("¿Borrar el torneo? Sus partidas se quedan como sueltas.")) return;
              try {
                await borrarTorneo(torneo.$id);
                onCambio();
                onVolver();
              } catch (error) {
                window.alert(error.message || "No se pudo borrar el torneo.");
              }
            }}
          >
            Borrar
          </button>
        )}
      </div>
      <p className="tenue">{diaLegible(torneo.inicio)}{torneo.descripcion && ` · ${torneo.descripcion}`}</p>
      {!partidas && <p className="tenue">Cargando partidas…</p>}
      {partidas && (
        <>
          <h3 className="liga-subtitulo">Clasificación del torneo</h3>
          <TablaClasificacion filas={clasificacion(partidas, nombreDe)} yo={usuario.$id} />
          <ListaPartidas titulo="Partidas" partidas={partidas} ctx={tctx} onAbrir={setAbierta} vacio="Aún no hay partidas en este torneo." />
        </>
      )}
      {partida && <DialogoPartida partida={partida} ctx={tctx} onCerrar={() => setAbierta(null)} />}
      {nueva && <DialogoNuevaPartida ctx={tctx} torneoId={torneo.$id} onCerrar={() => setNueva(false)} />}
    </>
  );
}

// ---------------------------------------------------------------------------
// Ligas (masters)

function Ligas({ datos, onCambio }) {
  const [nueva, setNueva] = useState(false);
  const [error, setError] = useState("");
  const activa = ligaActiva(datos.ligas);
  return (
    <>
      <div className="portada-grupo-titulo">
        <h2>Ligas</h2>
        <button className="btn btn-primario" onClick={() => setNueva(true)}>Nueva liga</button>
      </div>
      <p className="parrafo">
        La clasificación muestra la liga activa: la de inicio más reciente de las ya empezadas. Cada liga cuenta las
        partidas jugadas desde su inicio hasta el de la siguiente.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="liga-partidas">
        {datos.ligas.map((l) => (
          <li key={l.$id} className="panel liga-fila-liga">
            <strong>{l.nombre}</strong>
            <span className="tenue">desde el {diaLegible(l.inicio)}</span>
            {l.$id === activa?.liga.$id && <span className="liga-etiqueta">activa</span>}
            <button
              className="btn btn-mini btn-peligro"
              onClick={async () => {
                if (!window.confirm(`¿Borrar la liga «${l.nombre}»? Las partidas no se borran.`)) return;
                try { await borrarLiga(l.$id); onCambio(); } catch (e) { setError(e.message); }
              }}
            >
              Borrar
            </button>
          </li>
        ))}
      </ul>
      {nueva && <DialogoFecha titulo="Nueva liga" onGuardar={async (d) => { await crearLiga(d); onCambio(); }} onCerrar={() => setNueva(false)} />}
    </>
  );
}

/** Formulario de nombre + fecha de inicio (y descripción) para ligas y torneos. */
function DialogoFecha({ titulo, conDescripcion = false, onGuardar, onCerrar }) {
  const id = useId();
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [inicio, setInicio] = useState(() => aCampoFecha().slice(0, 11) + "00:00");
  const [estado, setEstado] = useState({ ocupado: false, error: "" });

  const enviar = async (e) => {
    e.preventDefault();
    setEstado({ ocupado: true, error: "" });
    try {
      await onGuardar({ nombre: nombre.trim(), inicio: deCampoFecha(inicio), ...(conDescripcion ? { descripcion: descripcion.trim() } : {}) });
      onCerrar();
    } catch (error) {
      setEstado({ ocupado: false, error: error.message });
    }
  };

  return (
    <div className="modal-fondo" onClick={() => !estado.ocupado && onCerrar()}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} onClick={(e) => e.stopPropagation()} onSubmit={enviar}>
        <div className="modal-cabecera">
          <h2 id={`${id}-t`}>{titulo}</h2>
          <button type="button" className="btn btn-mini" onClick={onCerrar}>Cerrar</button>
        </div>
        <div className="modal-opciones">
          <label>Nombre<input value={nombre} maxLength={120} onChange={(e) => setNombre(e.target.value)} required /></label>
          <label>Inicio<input type="datetime-local" value={inicio} onChange={(e) => setInicio(e.target.value)} required /></label>
          {conDescripcion && (
            <label style={{ gridColumn: "1 / -1" }}>Descripción
              <textarea value={descripcion} maxLength={2000} rows={3} onChange={(e) => setDescripcion(e.target.value)} />
            </label>
          )}
        </div>
        {estado.error && <p className="error" role="alert">{estado.error}</p>}
        <div className="modal-pie">
          <span />
          <button className="btn btn-primario" disabled={estado.ocupado || !nombre.trim() || !deCampoFecha(inicio)}>Crear</button>
        </div>
      </form>
    </div>
  );
}

const estilosLiga = `
.liga-pestanas { margin-bottom: 14px; }
.liga-perfil { margin: 0 0 14px; }
.liga-apuntarse { padding: 14px 16px; margin-bottom: 18px; max-width: 620px; }
.liga-apuntarse label { display: block; margin-bottom: 10px; }
.liga-apuntarse input { width: 100%; }
.liga-acciones { display: inline-flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.liga-bloque { margin-bottom: 18px; }
.liga-subtitulo {
  font-family: 'Barlow Condensed', sans-serif; font-weight: 600; font-size: 14px;
  letter-spacing: 0.06em; text-transform: uppercase; color: var(--tenue); margin: 14px 0 8px;
}
.liga-partidas { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.liga-partida {
  width: 100%; display: grid; grid-template-columns: 150px 1fr auto 1fr 120px; gap: 12px; align-items: center;
  text-align: left; background: var(--panel); border: 1px solid var(--linea); border-radius: 10px;
  padding: 10px 14px; color: var(--texto); cursor: pointer; font: inherit;
}
.liga-partida:hover { border-color: var(--acento); }
.liga-cuando { display: grid; gap: 2px; font-size: 13px; }
.liga-lado { display: flex; gap: 8px; align-items: center; min-width: 0; }
.liga-lado > span:nth-child(2) { display: grid; min-width: 0; }
.liga-lado.gana strong { color: var(--acento); }
.liga-lado.yo strong::after { content: " (tú)"; font-weight: 400; color: var(--tenue); }
.liga-faccion { font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.liga-icono { width: 28px; height: 28px; flex: none; display: grid; place-items: center; }
.liga-icono img { max-width: 100%; max-height: 100%; }
.liga-puntos { margin-left: auto; font-family: 'Barlow Condensed', sans-serif; font-size: 22px; font-weight: 700; }
.liga-puntos.grande { margin: 6px 0 0; font-size: 26px; }
.liga-vs { color: var(--tenue); font-size: 12px; text-transform: uppercase; }
.liga-estado { font-size: 12px; text-align: right; color: var(--tenue); }
.liga-estado.en_curso { color: var(--acento); }
.liga-estado.cancelada { text-decoration: line-through; }
.liga-etiqueta {
  display: inline-block; font-size: 11px; padding: 1px 6px; border-radius: 6px;
  border: 1px solid var(--acento); color: var(--acento); width: fit-content;
}
.liga-dos { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; }
.liga-jugador { padding: 12px; display: grid; gap: 8px; align-content: start; }
.liga-faccion-fija { display: flex; gap: 8px; align-items: center; }
.liga-elegir { display: grid; gap: 6px; }
.liga-turno { display: flex; gap: 10px; align-items: center; margin-top: 14px; }
.liga-turno strong { font-size: 20px; min-width: 2ch; text-align: center; }
.liga-estados { font-size: 12px; margin: 10px 0 0; padding-left: 18px; }
.liga-tabla { width: 100%; max-width: 760px; border-collapse: collapse; font-size: 14px; }
.liga-tabla th, .liga-tabla td { padding: 6px 8px; border-bottom: 1px solid var(--linea); text-align: center; }
.liga-tabla th { font-family: 'Barlow Condensed', sans-serif; color: var(--tenue); font-weight: 600; }
.liga-tabla .izq { text-align: left; }
.liga-tabla tr.yo td { background: rgba(255, 255, 255, 0.05); }
.liga-fila-liga { display: flex; gap: 12px; align-items: center; padding: 10px 14px; }
.liga-fila-liga .btn { margin-left: auto; }
@media (max-width: 720px) {
  .liga-partida { grid-template-columns: 1fr; }
  .liga-vs, .liga-estado { text-align: left; }
  .liga-dos { grid-template-columns: 1fr; }
}
`;
