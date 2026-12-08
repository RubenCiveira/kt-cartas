// Sección «Partidas»: las partidas en curso de este navegador y el montaje de
// una nueva. Montar es decidir tres cosas:
//
//  1. Mi baraja de operadores: una banda guardada (con sus nombres y copias) o
//     directamente una baraja con fichas de datos, un operativo de cada.
//  2. Qué está en juego de esa baraja: qué operativos salen a la mesa y qué
//     cartas de apoyo (ardides, equipo, reglas de facción) se llevan a la mano.
//  3. Barajas auxiliares: otras barajas que se consultan en las pestañas de
//     los lados (universal, operaciones, escenografía…).
//
// Arriba, las partidas de la liga en las que juegas (`#partidas=liga:<id>`
// abre tu mesa, ver `MesaLiga.jsx`); debajo, las partidas libres, sin rival
// registrado, que se guardan en este navegador. Abrir cualquiera pinta
// `ModoPartida` a pantalla completa.

import { useEffect, useMemo, useState } from "react";
import { listarBandas, listarJugadores, listarMisPartidasLiga } from "../appwrite.js";
import { useIconoBarajaUrl } from "../assets.js";
import { normalizarBanda } from "../data/bandas.js";
import { ESTADOS_PARTIDA, fechaLegible } from "../data/liga.js";
import { etiquetaTipo } from "../data/tipos.js";
import { esResumenes, etiquetaTipoBaraja } from "../data/tipos-baraja.js";
import {
  cartasDeApoyo, enJuegoPorDefecto, faccionDeLado, ladoEnLiga, MAX_NOMBRE_PARTIDA, operadoresDeBanda, operadoresDeBaraja,
  resolverPartida,
} from "../data/partidas.js";
import CabeceraPrincipal from "./CabeceraPrincipal.jsx";
import { operativosDe } from "./DialogoFichasCenitales.jsx";
import MesaLiga from "./MesaLiga.jsx";
import ModoPartida from "./ModoPartida.jsx";

export default function Partidas({
  usuario, barajas, partidas, partidaId, onPartida, onBarajas, onOperadores, onMazosImpresion, mazosImpresion,
  avatarUrl, onLogout,
}) {
  const abierta = partidas.partidas.find((p) => p.id === partidaId);
  const resuelta = useMemo(() => (abierta ? resolverPartida(abierta, barajas) : null), [abierta, barajas]);
  const [montando, setMontando] = useState(partidaId === "nueva");
  const irALiga = () => { window.location.hash = "liga=calendario"; };

  const cabecera = (
    <CabeceraPrincipal
      seccion="partidas"
      onBarajas={onBarajas}
      onOperadores={onOperadores}
      onPartidas={() => { setMontando(false); onPartida("1"); }}
      onMazosImpresion={onMazosImpresion}
      mazosImpresion={mazosImpresion}
      usuario={usuario}
      avatarUrl={avatarUrl}
      onLogout={onLogout}
    />
  );

  if (partidaId?.startsWith("liga:")) {
    return (
      <MesaLiga
        key={partidaId}
        usuario={usuario}
        barajas={barajas}
        partidaId={partidaId.slice(5)}
        cabecera={cabecera}
        onSalir={() => onPartida("1")}
        onLiga={irALiga}
      />
    );
  }

  if (abierta && resuelta) {
    return (
      <ModoPartida
        key={abierta.id}
        partida={abierta}
        resuelta={resuelta}
        onCambiar={(cambio) => partidas.actualizar(abierta.id, cambio)}
        onSalir={() => onPartida("1")}
        onTerminar={() => { partidas.borrar(abierta.id); onPartida("1"); }}
      />
    );
  }

  return (
    <div className="portada">
      {cabecera}
      <div className="portada-cuerpo">
        {montando ? (
          <MontarPartida
            usuario={usuario}
            barajas={barajas}
            onCancelar={() => setMontando(false)}
            onCrear={(datos) => {
              const p = partidas.crear(datos);
              setMontando(false);
              onPartida(p.id);
            }}
          />
        ) : (
          <>
            <PartidasDeLiga usuario={usuario} barajas={barajas} onAbrir={(id) => onPartida("liga:" + id)} onLiga={irALiga} />
            <div className="portada-grupo-titulo">
              <h2>Partidas libres</h2>
              <button className="btn btn-primario" onClick={() => setMontando(true)}>Nueva partida libre</button>
            </div>
            {partidaId && partidaId !== "1" && partidaId !== "nueva" && !abierta && (
              <p className="aviso-filtro" role="alert">Esa partida ya no existe en este navegador.</p>
            )}
            {!partidas.partidas.length && (
              <p className="parrafo">
                Sin rival en la liga: monta una con tu banda (o una baraja de equipo), elige qué está en juego y qué
                barajas quieres a mano para consultar.
              </p>
            )}
            <div className="portada-rejilla">
              {partidas.partidas.map((p) => (
                <TarjetaPartida key={p.id} partida={p} baraja={barajas.find((b) => b.clave === p.faccion)} onAbrir={() => onPartida(p.id)} />
              ))}
            </div>
            <p className="tenue mp-nota">
              Las partidas libres se guardan solo en este navegador. Las de liga se guardan en tu cuenta y cuentan para
              la clasificación.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/** Tus partidas de liga pendientes o en curso: las en curso se abren en la mesa. */
function PartidasDeLiga({ usuario, barajas, onAbrir, onLiga }) {
  const [datos, setDatos] = useState({ estado: "cargando", partidas: [], nombres: new Map() });

  useEffect(() => {
    let vivo = true;
    Promise.all([listarMisPartidasLiga(usuario.$id), listarJugadores()])
      .then(([partidas, jugadores]) => {
        if (vivo) setDatos({ estado: "listo", partidas, nombres: new Map(jugadores.map((j) => [j.$id, j.nombre])) });
      })
      .catch((error) => vivo && setDatos({ estado: "error", partidas: [], nombres: new Map(), error }));
    return () => { vivo = false; };
  }, [usuario.$id]);

  const nombreDe = (id) => datos.nombres.get(id) || "Rival";
  return (
    <section className="portada-grupo">
      <div className="portada-grupo-titulo">
        <h2>Partidas de liga</h2>
        <button className="btn btn-mini" onClick={onLiga}>Calendario de la liga</button>
      </div>
      {datos.estado === "cargando" && <p className="tenue" role="status">Cargando tus partidas de liga…</p>}
      {datos.estado === "error" && (
        <p className="tenue">
          {datos.error?.code === 404 ? "La liga aún no está publicada en Appwrite." : "No se pudieron cargar tus partidas de liga."}
        </p>
      )}
      {datos.estado === "listo" && !datos.partidas.length && (
        <p className="parrafo">No juegas ninguna partida de liga pendiente. Se programan desde el calendario de la liga.</p>
      )}
      <div className="portada-rejilla">
        {datos.partidas.map((p) => {
          const lado = ladoEnLiga(p, usuario.$id);
          const { faccion } = faccionDeLado(p, lado);
          const rival = nombreDe(lado === "a" ? p.jugadorB : p.jugadorA);
          return (
            <TarjetaLiga
              key={p.$id}
              titulo={`Contra ${rival}`}
              baraja={barajas.find((b) => b.clave === faccion)}
              detalle={`${ESTADOS_PARTIDA[p.estado]}${p.estado === "en_curso" ? ` · punto de inflexión ${p.turno}` : ""} · ${fechaLegible(p.fecha)}`}
              pie={p.estado === "en_curso" ? "Abrir tu mesa" : "Elegid facción y empezadla desde la liga"}
              onAbrir={p.estado === "en_curso" ? () => onAbrir(p.$id) : onLiga}
            />
          );
        })}
      </div>
    </section>
  );
}

function TarjetaLiga({ titulo, baraja, detalle, pie, onAbrir }) {
  const icono = useIconoBarajaUrl(baraja?.icono);
  return (
    <button className="portada-baraja" type="button" onClick={onAbrir}>
      <span className="portada-baraja-icono"><img src={icono} alt="" /></span>
      <span className="portada-baraja-texto">
        <strong>{titulo}</strong>
        <span className="tenue">{baraja?.nombre || "Sin facción elegida"} · {detalle}</span>
        <span className="portada-baraja-tipos">{pie}</span>
      </span>
    </button>
  );
}

function TarjetaPartida({ partida, baraja, onAbrir }) {
  const icono = useIconoBarajaUrl(baraja?.icono);
  return (
    <button className="portada-baraja" type="button" disabled={!baraja} onClick={onAbrir}>
      <span className="portada-baraja-icono"><img src={icono} alt="" /></span>
      <span className="portada-baraja-texto">
        <strong>{partida.nombre}</strong>
        <span className="tenue">
          {baraja?.nombre || partida.faccion} · punto de inflexión {partida.ronda} · {partida.operadores.length} operativo(s)
        </span>
        <span className="portada-baraja-tipos">{new Date(partida.creada).toLocaleString()}</span>
        {!baraja && <span className="tenue">Baraja no disponible</span>}
      </span>
    </button>
  );
}

/**
 * El montaje de una mesa. Con `fijo` ({ titulo, nombre, faccion, bandaId }) la
 * facción ya está decidida —la de tu lado en una partida de liga—: solo se
 * ofrecen tus bandas de esa facción y su baraja, y el nombre no se pregunta.
 */
export function MontarPartida({ usuario, barajas, onCancelar, onCrear, fijo = null, ocupado = false }) {
  const [bandas, setBandas] = useState({ estado: "cargando", lista: [] });
  // "banda:<id>" | "baraja:<clave>"
  const [origen, setOrigen] = useState(() => (fijo ? "baraja:" + fijo.faccion : ""));
  const [nombre, setNombre] = useState(() => fijo?.nombre || `Partida del ${new Date().toLocaleDateString()}`);
  const [fuera, setFuera] = useState(() => new Set()); // operativos que NO juegan
  const [enJuego, setEnJuego] = useState(() => new Set());
  const [auxiliares, setAuxiliares] = useState(() => new Set());
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelado = false;
    listarBandas(usuario.$id)
      .then((rows) => {
        if (cancelado) return;
        const lista = rows.map(normalizarBanda).filter((b) => !fijo || b.faccion === fijo.faccion);
        setBandas({ estado: "listo", lista });
        // La banda elegida en la liga, si sigue siendo tuya, es el punto de partida.
        if (fijo?.bandaId && lista.some((b) => b.id === fijo.bandaId)) setOrigen("banda:" + fijo.bandaId);
      })
      .catch(() => !cancelado && setBandas({ estado: "error", lista: [] }));
    return () => { cancelado = true; };
  }, [usuario.$id]);

  const conOperativos = useMemo(
    () => barajas.filter((b) => !esResumenes(b.tipo) && b.cartas.some((c) => c.tipo === "datacard") && (!fijo || b.clave === fijo.faccion)),
    [barajas, fijo]
  );

  // Lo que sale del origen elegido: la baraja, la banda (si la hay) y sus operativos.
  const eleccion = useMemo(() => {
    const [tipo, id] = origen.split(/:(.*)/s);
    if (tipo === "banda") {
      const banda = bandas.lista.find((b) => b.id === id);
      const baraja = banda && barajas.find((b) => b.clave === banda.faccion);
      return baraja ? { baraja, banda, operadores: operadoresDeBanda(banda) } : null;
    }
    if (tipo === "baraja") {
      const baraja = barajas.find((b) => b.clave === id);
      return baraja ? { baraja, banda: null, operadores: operadoresDeBaraja(operativosDe(baraja.cartas)) } : null;
    }
    return null;
  }, [origen, bandas.lista, barajas]);

  const grupos = useMemo(() => cartasDeApoyo(eleccion?.baraja.cartas), [eleccion]);

  // Al cambiar de origen, todos los operativos juegan y las cartas por defecto.
  useEffect(() => {
    setFuera(new Set());
    setEnJuego(new Set((eleccion?.baraja.cartas || []).filter(enJuegoPorDefecto).map((c) => c.id)));
    setAuxiliares((previas) => new Set([...previas].filter((clave) => clave !== eleccion?.baraja.clave)));
  }, [eleccion]);

  const alternar = (set, setter, id) => {
    const nuevo = new Set(set);
    if (nuevo.has(id)) nuevo.delete(id); else nuevo.add(id);
    setter(nuevo);
  };
  const operadores = eleccion ? eleccion.operadores.filter((op) => !fuera.has(op.id)) : [];
  const candidatasAux = barajas.filter((b) => !esResumenes(b.tipo) && b.clave !== eleccion?.baraja.clave);

  // `onCrear` puede ser asíncrono (en la liga escribe la fila de estado): su
  // error se queda en el formulario para reintentar.
  async function crear(e) {
    e.preventDefault();
    setError("");
    try {
      await onCrear({
        nombre,
        faccion: eleccion?.baraja.clave,
        bandaId: eleccion?.banda?.id || null,
        operadores,
        cartas: [...enJuego],
        auxiliares: [...auxiliares],
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="mp-montar" onSubmit={crear}>
      <div className="portada-grupo-titulo">
        <h2>{fijo?.titulo || "Nueva partida libre"}</h2>
      </div>

      {fijo && !conOperativos.length && (
        <p className="aviso-filtro" role="alert">La facción de tu lado ({fijo.faccion}) no está entre tus barajas.</p>
      )}

      {!fijo && (
        <label className="mp-campo">
          <span>Nombre</span>
          <input value={nombre} maxLength={MAX_NOMBRE_PARTIDA} onChange={(e) => setNombre(e.target.value)} required />
        </label>
      )}

      <label className="mp-campo">
        <span>Mi baraja de operadores</span>
        <select value={origen} onChange={(e) => setOrigen(e.target.value)} required>
          <option value="" disabled>Elige una banda o una baraja…</option>
          {bandas.lista.length > 0 && (
            <optgroup label="Mis bandas">
              {bandas.lista.map((b) => (
                <option key={b.id} value={"banda:" + b.id} disabled={!barajas.some((x) => x.clave === b.faccion)}>
                  {b.nombre} ({barajas.find((x) => x.clave === b.faccion)?.nombre || b.faccion})
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Barajas con operativos">
            {conOperativos.map((b) => (
              <option key={b.clave} value={"baraja:" + b.clave}>{b.nombre}</option>
            ))}
          </optgroup>
        </select>
        {bandas.estado === "cargando" && <small className="tenue">Cargando tus bandas…</small>}
        {bandas.estado === "error" && <small className="tenue">No se pudieron cargar tus bandas; puedes partir de una baraja.</small>}
      </label>

      {eleccion && (
        <>
          <fieldset className="mp-grupo">
            <legend>Operativos en juego <em className="tenue">{operadores.length}/{eleccion.operadores.length}</em></legend>
            <div className="mp-opciones">
              {eleccion.operadores.map((op) => (
                <label key={op.id} className="mp-opcion">
                  <input type="checkbox" checked={!fuera.has(op.id)} onChange={() => alternar(fuera, setFuera, op.id)} />
                  <span>
                    {op.nombre}
                    {op.nombre !== op.titulo && <small className="tenue"> · {op.titulo}</small>}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {grupos.map((g) => (
            <fieldset className="mp-grupo" key={g.tipo}>
              <legend>
                {etiquetaTipo(g.tipo)}{" "}
                <em className="tenue">{g.cartas.filter((c) => enJuego.has(c.id)).length}/{g.cartas.length}</em>
                <button type="button" className="btn btn-mini" onClick={() => setEnJuego(new Set([...enJuego, ...g.cartas.map((c) => c.id)]))}>Todas</button>
                <button type="button" className="btn btn-mini" onClick={() => setEnJuego(new Set([...enJuego].filter((id) => !g.cartas.some((c) => c.id === id))))}>Ninguna</button>
              </legend>
              <div className="mp-opciones">
                {g.cartas.map((c) => (
                  <label key={c.id} className="mp-opcion">
                    <input type="checkbox" checked={enJuego.has(c.id)} onChange={() => alternar(enJuego, setEnJuego, c.id)} />
                    <span>{c.titulo || "Sin título"}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </>
      )}

      <fieldset className="mp-grupo">
        <legend>Barajas auxiliares <em className="tenue">a los lados, para consultar</em></legend>
        <div className="mp-opciones">
          {candidatasAux.map((b) => (
            <label key={b.clave} className="mp-opcion">
              <input type="checkbox" checked={auxiliares.has(b.clave)} onChange={() => alternar(auxiliares, setAuxiliares, b.clave)} />
              <span>
                {b.nombre} <small className="tenue">· {etiquetaTipoBaraja(b.tipo)}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {error && <p className="aviso-filtro" role="alert">{error}</p>}
      <div className="modal-pie">
        <button type="button" className="btn" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={ocupado || !eleccion || !operadores.length}>
          {fijo ? "Llevar a la mesa" : "Empezar partida"}
        </button>
      </div>
    </form>
  );
}
