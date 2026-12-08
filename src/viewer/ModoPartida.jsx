// La partida en la mesa. Toda la ventana para una carta en el centro, tan
// grande como quepa; a su lado los marcadores del operativo que se está
// viendo; abajo, como una mano de naipes, los operativos y las cartas de apoyo
// en juego para saltar de una a otra; y a los lados, en pestañas, las barajas
// auxiliares para consultar una regla sin salir de la partida.
//
// La mecánica de la mano (abanico mientras asome lo bastante de cada naipe, en
// fila con desplazamiento si no) es la del modo partida de warhost. Los
// marcadores salen de `data/marcadores.js`: este componente no conoce ninguno
// por su nombre, pinta el control que pide cada `tipo`.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import CartaFace from "../cards/CartaFace.jsx";
import { useAssetUrl } from "../assets.js";
import { etiquetaTipo } from "../data/tipos.js";
import { conDerivados, fichasDeFaccion, heridasMaximas, MARCADORES, marcasCortas } from "../data/marcadores.js";
import { alternarFicha, estadoDe, marcar, nuevaRonda } from "../data/partidas.js";

const PX_MM = 96 / 25.4;
/** Ancho de cada naipe, en px: el mismo que en la hoja de estilos. */
const ANCHO_NAIPE = 116;
/** Lo mínimo que tiene que asomar cada naipe del abanico para leerlo y acertar con el dedo. */
const ASOMA_MINIMO = 60;

const medidas = (carta) => (carta?.tipo === "datacard" ? [121, 70] : [70, 121]);

/**
 * Una carta a tamaño de diseño, escalada en bloque al hueco que la contiene:
 * entera (`contener`) o al ancho, creciendo hacia abajo (`ancho`).
 */
export function CartaEscalada({ carta, ajuste = "contener", maximo = 2.2 }) {
  const ref = useRef(null);
  const [escala, setEscala] = useState(0.5);
  const [ancho, alto] = medidas(carta);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const recalcular = () => {
      const { width, height } = el.getBoundingClientRect();
      if (!width) return;
      const porAncho = width / (ancho * PX_MM);
      const e = ajuste === "ancho" || !height ? porAncho : Math.min(porAncho, height / (alto * PX_MM));
      setEscala(Math.max(0.2, Math.min(maximo, e)));
    };
    recalcular();
    const observador = new ResizeObserver(recalcular);
    observador.observe(el);
    return () => observador.disconnect();
  }, [ancho, alto, ajuste, maximo]);

  return (
    <div ref={ref} className={"mp-lienzo" + (ajuste === "ancho" ? " al-ancho" : "")}>
      <div style={{ width: ancho * PX_MM * escala, height: alto * PX_MM * escala }}>
        <div style={{ width: ancho + "mm", height: alto + "mm", transform: `scale(${escala})`, transformOrigin: "top left" }}>
          <CartaFace carta={carta} />
        </div>
      </div>
    </div>
  );
}

/**
 * Sin más props es una partida libre: el punto de inflexión es local y
 * «Terminar» la borra. Una partida de liga pasa además `onNuevaRonda` (el
 * turno lo lleva el servidor), `guardado` (cómo va la escritura de su fila),
 * `aviso` (p. ej. el rival ya ha pasado de punto de inflexión) y `fin`, el
 * diálogo de cierre con su etiqueta: `{ etiqueta, render: (cancelar) => … }`.
 * Con `rival` ({ nombre, mesa, resuelta, actualizado }) sale su resumen en la
 * barra y una pestaña «Rival» que abre su mesa en solo lectura.
 */
export default function ModoPartida({ partida, resuelta, onCambiar, onSalir, onTerminar, onNuevaRonda, guardado, aviso, fin, rival }) {
  const { baraja, operadores, apoyo, auxiliares, faltan } = resuelta;
  const fichas = useMemo(() => fichasDeFaccion(baraja?.fichas), [baraja]);

  // La mano: los operativos primero, luego las cartas de apoyo en juego.
  const naipes = useMemo(
    () => [
      ...operadores.filter((op) => op.ficha).map((op) => ({ clave: "op:" + op.id, op })),
      ...apoyo.map((carta) => ({ clave: "c:" + carta.id, carta })),
    ],
    [operadores, apoyo]
  );
  const [claveActual, setClaveActual] = useState(naipes[0]?.clave || "");
  const [cara, setCara] = useState(0);
  const [cajon, setCajon] = useState(null); // { clave, cartaId, filtro }
  // La mesa del rival es otro cajón: abrir uno cierra el otro.
  const [verRival, setVerRival] = useState(false);
  const [vistoRival, setVistoRival] = useState(rival?.actualizado || "");
  const rivalNuevo = Boolean(rival?.actualizado && rival.actualizado !== vistoRival && !verRival);
  const abrirRival = () => { setCajon(null); setVerRival((v) => !v); setVistoRival(rival?.actualizado || ""); };
  const abrirCajon = (clave) => { setVerRival(false); setCajon(cajon?.clave === clave ? null : { clave, cartaId: null, filtro: "" }); };
  useEffect(() => { if (verRival) setVistoRival(rival?.actualizado || ""); }, [verRival, rival?.actualizado]);
  const [confirmandoFin, setConfirmandoFin] = useState(false);
  const [completa, setCompleta] = useState(Boolean(document.fullscreenElement));
  const [anchoMano, setAnchoMano] = useState(0);
  const manoRef = useRef(null);

  const indiceActual = Math.max(0, naipes.findIndex((n) => n.clave === claveActual));
  const actual = naipes[indiceActual];
  const cartaActual = actual?.op ? actual.op.datos[Math.min(cara, actual.op.datos.length - 1)] || actual.op.ficha : actual?.carta;

  const estadoOp = (op) => conDerivados(estadoDe(partida, op.id), heridasMaximas(op.ficha));
  const activados = operadores.filter((op) => estadoDe(partida, op.id).activacion === "activado").length;

  function elegir(indice) {
    const n = naipes[(indice + naipes.length) % naipes.length];
    if (!n) return;
    setClaveActual(n.clave);
    setCara(0);
  }

  // La pantalla completa la puede quitar el navegador (Escape, gesto): el
  // botón sigue a lo que hay de verdad.
  useEffect(() => {
    const desbordeAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const alCambiar = () => setCompleta(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", alCambiar);
    return () => {
      document.removeEventListener("fullscreenchange", alCambiar);
      document.body.style.overflow = desbordeAnterior;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    const mano = manoRef.current;
    if (!mano) return undefined;
    const observador = new ResizeObserver(([e]) => setAnchoMano(e.contentRect.width));
    observador.observe(mano);
    return () => observador.disconnect();
  }, []);

  // Flechas para pasar de naipe; Escape cierra el cajón lateral.
  useEffect(() => {
    const tecla = (e) => {
      if (confirmandoFin || e.target instanceof HTMLInputElement) return;
      if (e.key === "Escape") { setCajon(null); setVerRival(false); }
      else if (e.key === "ArrowRight") elegir(indiceActual + 1);
      else if (e.key === "ArrowLeft") elegir(indiceActual - 1);
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  });

  // El abanico se abre hasta donde deja el ancho, con naipe y medio de margen
  // a cada lado; con muchos naipes se solapan más y se inclinan menos.
  const huecos = Math.max(1, naipes.length - 1);
  const paso = (anchoMano - 3 * ANCHO_NAIPE) / huecos;
  const enAbanico = paso >= ASOMA_MINIMO;
  const pasoNaipe = Math.min(76, paso);
  const giroNaipe = Math.min(4, 30 / huecos);

  useEffect(() => {
    const mano = manoRef.current;
    const activa = mano?.querySelector(".activa");
    if (enAbanico || !mano || !activa) return;
    mano.scrollTo({ left: activa.offsetLeft - (mano.clientWidth - activa.offsetWidth) / 2, behavior: "smooth" });
  }, [enAbanico, indiceActual]);

  const cambiarContador = (campo, delta) => onCambiar((p) => ({ ...p, [campo]: Math.max(0, (p[campo] || 0) + delta) }));
  const alternarPantallaCompleta = () =>
    (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined);

  const izquierda = auxiliares.filter((_, i) => i % 2 === 0);
  const derecha = auxiliares.filter((_, i) => i % 2 === 1);

  return (
    <div className="mp" role="dialog" aria-modal="true" aria-label={"Partida: " + partida.nombre}>
      <header className="mp-barra">
        <h1 className="mp-titulo">
          {partida.nombre}
          <span className="tenue"> · {baraja?.nombre || partida.faccion}</span>
        </h1>
        <div className="mp-ronda">
          <span>
            <strong>Punto de inflexión {partida.ronda}</strong> · {activados}/{operadores.length} activados
          </span>
          <button className="btn btn-mini" onClick={() => (onNuevaRonda ? onNuevaRonda() : onCambiar(nuevaRonda))} title="Prepara a todos los operativos y reinicia lo que dura un punto de inflexión">
            Nuevo punto de inflexión
          </button>
        </div>
        <Contador etiqueta="PM" titulo="Puntos de mando" valor={partida.pm} onCambio={(d) => cambiarContador("pm", d)} />
        <Contador etiqueta="PV" titulo="Puntos de victoria" valor={partida.pv} onCambio={(d) => cambiarContador("pv", d)} />
        {rival && (
          <button className={"mp-rival-resumen" + (rivalNuevo ? " nuevo" : "")} onClick={abrirRival} title="Ver la mesa del rival">
            {rival.nombre}
            {rival.mesa ? (
              <span className="tenue">
                {" "}· {contarActivados(rival.mesa)}/{rival.mesa.operadores.length} activados · PV {rival.mesa.pv}
              </span>
            ) : <span className="tenue"> · montando su mesa</span>}
          </button>
        )}
        <div className="mp-acciones">
          {guardado && <span className={"mp-guardado " + guardado.estado} role="status" title={guardado.detalle || ""}>{guardado.texto}</span>}
          {document.fullscreenEnabled && (
            <button className={"btn btn-mini" + (completa ? " activa" : "")} aria-pressed={completa} title="Pantalla completa" onClick={alternarPantallaCompleta}>
              ⛶
            </button>
          )}
          <button className="btn btn-mini" onClick={() => setConfirmandoFin(true)}>{fin?.etiqueta || "Terminar"}</button>
          <button className="btn btn-mini btn-primario" onClick={onSalir} title="Sal sin perder nada: la partida sigue guardada">
            Salir
          </button>
        </div>
        <span className="mp-progreso" aria-hidden="true">
          <span style={{ width: `${operadores.length ? (activados / operadores.length) * 100 : 0}%` }} />
        </span>
      </header>

      {aviso}
      {faltan.length > 0 && (
        <p className="aviso-filtro mp-aviso" role="alert">
          Ya no están en su baraja: {faltan.join(", ")}. Siguen guardados en la partida, pero no se pueden mostrar.
        </p>
      )}

      <div className="mp-cuerpo">
        <Pestanas barajas={izquierda} lado="izq" abierta={cajon?.clave} onAbrir={abrirCajon} />

        <div className="mp-centro">
          <div className="mp-escena">
            {actual?.op && actual.op.datos.length > 1 && (
              <div className="chips mp-caras">
                {actual.op.datos.map((c, i) => (
                  <button key={c.id} className={"chip" + (i === cara ? " activa" : "")} onClick={() => setCara(i)}>
                    {i === 0 ? "Ficha" : "Continuación"}
                  </button>
                ))}
              </div>
            )}
            <div className={"mp-carta" + (actual?.op && estadoOp(actual.op).activacion === "activado" ? " activada" : "")}>
              {cartaActual ? <CartaEscalada carta={cartaActual} /> : <p className="parrafo">No hay nada en juego.</p>}
            </div>
          </div>

          {actual?.op && (
            <PanelMarcadores
              op={actual.op}
              estado={estadoOp(actual.op)}
              fichas={fichas}
              onMarcar={(id, valor) => onCambiar((p) => marcar(p, actual.op.id, id, valor, heridasMaximas(actual.op.ficha)))}
              onFicha={(fichaId) => onCambiar((p) => alternarFicha(p, actual.op.id, fichaId))}
            />
          )}
        </div>

        <Pestanas
          barajas={derecha}
          lado="der"
          abierta={cajon?.clave}
          onAbrir={abrirCajon}
          antes={rival && (
            <button role="tab" aria-selected={verRival} className={"mp-pestana-rival" + (verRival ? " activa" : "") + (rivalNuevo ? " nuevo" : "")} onClick={abrirRival}>
              <span>Rival{rivalNuevo ? " ●" : ""}</span>
            </button>
          )}
        />
      </div>

      <nav ref={manoRef} className={"mp-mano" + (enAbanico ? "" : " desplazable")} aria-label="En juego">
        {naipes.map((n, indice) => {
          const desvio = indice - (naipes.length - 1) / 2;
          const estado = n.op ? estadoOp(n.op) : null;
          const marcas = estado ? marcasCortas(estado) : [];
          return (
            <button
              key={n.clave}
              type="button"
              className={[
                "mp-naipe",
                n.op ? "operativo" : "apoyo",
                n === actual ? "activa" : "",
                estado?.activacion === "activado" ? "activado" : "",
                estado?.incapacitado ? "incapacitado" : "",
              ].filter(Boolean).join(" ")}
              aria-current={n === actual ? "true" : undefined}
              title={n.op ? [n.op.nombre, n.op.titulo, ...marcas.map((m) => m.titulo)].join(" · ") : n.carta.titulo}
              style={enAbanico ? { left: `calc(50% - ${ANCHO_NAIPE / 2}px + ${desvio * pasoNaipe}px)`, transform: `rotate(${desvio * giroNaipe}deg)` } : undefined}
              onClick={() => elegir(indice)}
            >
              <span className="mp-naipe-nombre">
                {estado && estado.maximo > 0 && (
                  <em className={"mp-naipe-heridas" + (estado.herido ? " herido" : "")}>{estado.restantes}</em>
                )}
                {n.op ? n.op.nombre : n.carta.titulo}
              </span>
              {n.op ? (
                <span className="mp-naipe-marcas">
                  {marcas.map((m) => (
                    <i key={m.id} style={{ background: m.color }}>{m.texto}</i>
                  ))}
                </span>
              ) : (
                <span className="mp-naipe-tipo">{etiquetaTipo(n.carta.tipo)}</span>
              )}
            </button>
          );
        })}
      </nav>

      {cajon && (
        <Cajon
          baraja={auxiliares.find((b) => b.clave === cajon.clave)}
          lado={izquierda.some((b) => b.clave === cajon.clave) ? "izq" : "der"}
          estado={cajon}
          onEstado={(cambio) => setCajon((c) => ({ ...c, ...cambio }))}
          onCerrar={() => setCajon(null)}
        />
      )}

      {verRival && rival && <CajonRival rival={rival} onCerrar={() => setVerRival(false)} />}

      {confirmandoFin && fin && (
        <div className="modal-fondo mp-modal" onClick={() => setConfirmandoFin(false)}>
          <div className="modal" role="dialog" aria-label={fin.etiqueta} onClick={(e) => e.stopPropagation()}>
            {fin.render(() => setConfirmandoFin(false))}
          </div>
        </div>
      )}
      {confirmandoFin && !fin && (
        <div className="modal-fondo mp-modal" onClick={() => setConfirmandoFin(false)}>
          <div className="modal" role="alertdialog" aria-label="Terminar partida" onClick={(e) => e.stopPropagation()}>
            <div className="modal-cabecera"><h2>Terminar partida</h2></div>
            <p className="parrafo">Se borra la partida y todos sus marcadores. Para dejarla a medias usa «Salir».</p>
            <div className="modal-pie">
              <button className="btn" onClick={() => setConfirmandoFin(false)}>Cancelar</button>
              <button className="btn btn-aviso" onClick={onTerminar}>Terminar y borrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Contador({ etiqueta, titulo, valor, onCambio }) {
  return (
    <span className="mp-contador" title={titulo}>
      <button className="btn btn-mini" aria-label={`Quitar 1 ${titulo}`} disabled={!valor} onClick={() => onCambio(-1)}>−</button>
      <span>{etiqueta} <strong>{valor || 0}</strong></span>
      <button className="btn btn-mini" aria-label={`Sumar 1 ${titulo}`} onClick={() => onCambio(1)}>+</button>
    </span>
  );
}

/** Los marcadores del operativo que se está viendo, un control por `tipo`. */
function PanelMarcadores({ op, estado, fichas, onMarcar, onFicha }) {
  return (
    <aside className="mp-marcadores" aria-label={"Marcadores de " + op.nombre}>
      <h2 className="mp-marcadores-nombre">
        {op.nombre}
        {op.nombre !== op.titulo && <span className="tenue">{op.titulo}</span>}
      </h2>
      {MARCADORES.map((m) => {
        if (m.tipo === "exclusivo") {
          return (
            <div key={m.id} className="mp-segmentado" role="group" aria-label={m.label} title={m.descripcion}>
              {m.opciones.map((o) => (
                <button
                  key={o.id}
                  className={estado[m.id] === o.id ? "marcado" : ""}
                  style={estado[m.id] === o.id ? { background: o.color, borderColor: o.color } : undefined}
                  aria-pressed={estado[m.id] === o.id}
                  onClick={() => onMarcar(m.id, o.id)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          );
        }
        if (m.tipo === "heridas") {
          return (
            <div key={m.id} className="mp-paso" title={m.descripcion}>
              {/* Se cuentan las que le quedan, como en la mesa: − encaja una, + la recupera. */}
              <button aria-label="Encajar una herida" disabled={estado.maximo > 0 && estado.restantes <= 0} onClick={() => onMarcar(m.id, estado.heridas + 1)}>−</button>
              <span>
                {m.label} <strong>{estado.restantes}</strong>{estado.maximo ? `/${estado.maximo}` : ""}
              </span>
              <button aria-label="Recuperar una herida" disabled={!estado.heridas} onClick={() => onMarcar(m.id, estado.heridas - 1)}>+</button>
            </div>
          );
        }
        if (m.tipo === "contador") {
          return (
            <div key={m.id} className="mp-paso" title={m.descripcion}>
              <button aria-label={`Bajar ${m.label}`} disabled={estado[m.id] <= m.min} onClick={() => onMarcar(m.id, estado[m.id] - 1)}>−</button>
              <span>{m.label} <strong>{estado[m.id] > 0 ? "+" : ""}{estado[m.id]}</strong></span>
              <button aria-label={`Subir ${m.label}`} disabled={estado[m.id] >= m.max} onClick={() => onMarcar(m.id, estado[m.id] + 1)}>+</button>
            </div>
          );
        }
        if (m.tipo === "alternar") {
          return (
            <button
              key={m.id}
              className={"mp-alternar" + (estado[m.id] ? " marcado" : "")}
              style={estado[m.id] ? { background: m.color, borderColor: m.color } : undefined}
              aria-pressed={estado[m.id]}
              title={m.descripcion}
              onClick={() => onMarcar(m.id, !estado[m.id])}
            >
              {m.label}
            </button>
          );
        }
        // Derivados: solo se enseñan cuando se cumplen.
        return estado[m.id] ? (
          <span key={m.id} className="mp-derivado" style={{ borderColor: m.color, color: m.color }} title={m.descripcion}>
            {m.label}
          </span>
        ) : null;
      })}
      {fichas.length > 0 && (
        <div className="mp-fichas" role="group" aria-label="Fichas de facción">
          {fichas.map((f) => (
            <FichaBoton key={f.id} ficha={f} puesta={estado.fichas.includes(f.id)} onClick={() => onFicha(f.id)} />
          ))}
        </div>
      )}
    </aside>
  );
}

function FichaBoton({ ficha, puesta, onClick }) {
  const url = useAssetUrl(ficha.imagen);
  return (
    <button className={"mp-ficha" + (puesta ? " marcado" : "")} aria-pressed={puesta} title={ficha.label} onClick={onClick}>
      {url ? <img src={url} alt="" /> : <span>{ficha.texto || ficha.label.slice(0, 2)}</span>}
      <small>{ficha.label}</small>
    </button>
  );
}

function Pestanas({ barajas, lado, abierta, onAbrir, antes = null }) {
  if (!barajas.length && !antes) return null;
  return (
    <div className={"mp-lateral " + lado} role="tablist" aria-label="Barajas auxiliares">
      {antes}
      {barajas.map((b) => (
        <button key={b.clave} role="tab" aria-selected={abierta === b.clave} className={abierta === b.clave ? "activa" : ""} onClick={() => onAbrir(b.clave)}>
          <span>{b.nombre}</span>
        </button>
      ))}
    </div>
  );
}

/** Una baraja auxiliar abierta en su lado: lista con buscador y, al elegir, la carta al ancho. */
function Cajon({ baraja, lado, estado, onEstado, onCerrar }) {
  if (!baraja) return null;
  const filtro = estado.filtro.trim().toLowerCase();
  const cartas = baraja.cartas.filter((c) => !filtro || (c.titulo || "").toLowerCase().includes(filtro));
  const carta = baraja.cartas.find((c) => c.id === estado.cartaId);
  return (
    <div className="mp-cajon-fondo" onClick={onCerrar}>
      <section className={"mp-cajon " + lado} aria-label={baraja.nombre} onClick={(e) => e.stopPropagation()}>
        <header className="mp-cajon-cabecera">
          {carta ? (
            <button className="btn btn-mini" onClick={() => onEstado({ cartaId: null })}>← Lista</button>
          ) : null}
          <h2>{carta ? carta.titulo : baraja.nombre}</h2>
          <button className="btn btn-mini" onClick={onCerrar} aria-label="Cerrar">✕</button>
        </header>
        {carta ? (
          <div className="mp-cajon-carta">
            <CartaEscalada carta={carta} ajuste="ancho" />
          </div>
        ) : (
          <>
            <input
              className="mp-cajon-buscar"
              type="search"
              placeholder="Buscar carta…"
              value={estado.filtro}
              autoFocus
              onChange={(e) => onEstado({ filtro: e.target.value })}
            />
            <ul className="mp-cajon-lista">
              {cartas.map((c) => (
                <li key={c.id}>
                  <button onClick={() => onEstado({ cartaId: c.id })}>
                    <strong>{c.titulo || "Sin título"}</strong>
                    <span className="tenue">{etiquetaTipo(c.tipo)}</span>
                  </button>
                </li>
              ))}
              {!cartas.length && <li className="tenue">Nada coincide.</li>}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

const contarActivados = (mesa) => mesa.operadores.filter((op) => estadoDe(mesa, op.id).activacion === "activado").length;

/** Los marcadores de un operativo en palabras, para la mesa del rival (solo lectura). */
function marcadoresEnTexto(estado, fichas) {
  const lineas = [];
  for (const m of MARCADORES) {
    const v = estado[m.id];
    if (m.tipo === "exclusivo") lineas.push(`${m.label}: ${m.opciones.find((o) => o.id === v)?.label || "—"}`);
    else if (m.tipo === "heridas") lineas.push(`Heridas: ${estado.restantes}${estado.maximo ? "/" + estado.maximo : ""}`);
    else if ((m.tipo === "alternar" || m.tipo === "derivado") && v) lineas.push(m.label);
    else if (m.tipo === "contador" && v) lineas.push(`${m.label}: ${v > 0 ? "+" : ""}${v}`);
  }
  if (fichas.length) lineas.push(`Fichas: ${fichas.join(", ")}`);
  return lineas;
}

/**
 * La mesa del rival, en vivo y de solo lectura: sus operativos con heridas y
 * marcadores, y sus cartas en juego. Pulsar uno enseña su carta y el detalle.
 */
function CajonRival({ rival, onCerrar }) {
  const [sel, setSel] = useState(null); // { tipo: "op" | "carta", id }
  const { mesa, resuelta } = rival;
  const op = sel?.tipo === "op" ? resuelta?.operadores.find((o) => o.id === sel.id) : null;
  const carta = sel?.tipo === "carta" ? resuelta?.apoyo.find((c) => c.id === sel.id) : null;
  const estadoOp = (o) => conDerivados(estadoDe(mesa, o.id), heridasMaximas(o.ficha));
  const titulo = op ? op.nombre : carta ? carta.titulo : `Rival · ${rival.nombre}`;

  return (
    <div className="mp-cajon-fondo" onClick={onCerrar}>
      <section className="mp-cajon der mp-cajon-rival" aria-label={"Mesa de " + rival.nombre} onClick={(e) => e.stopPropagation()}>
        <header className="mp-cajon-cabecera">
          {sel && <button className="btn btn-mini" onClick={() => setSel(null)}>← Mesa</button>}
          <h2>{titulo}</h2>
          <button className="btn btn-mini" onClick={onCerrar} aria-label="Cerrar">✕</button>
        </header>

        {!mesa || !resuelta ? (
          <p className="parrafo">{rival.nombre} todavía no ha montado su mesa.</p>
        ) : op ? (
          <div className="mp-cajon-carta">
            {op.datos.map((c) => <CartaEscalada key={c.id} carta={c} ajuste="ancho" />)}
            <ul className="mp-rival-detalle">
              {marcadoresEnTexto(estadoOp(op), estadoOp(op).fichas).map((l) => <li key={l}>{l}</li>)}
            </ul>
          </div>
        ) : carta ? (
          <div className="mp-cajon-carta"><CartaEscalada carta={carta} ajuste="ancho" /></div>
        ) : (
          <>
            <p className="tenue mp-rival-cifras">
              Punto de inflexión {mesa.ronda} · {contarActivados(mesa)}/{mesa.operadores.length} activados · PM {mesa.pm} · PV {mesa.pv}
              {rival.actualizado && <> · {new Date(rival.actualizado).toLocaleTimeString()}</>}
            </p>
            <ul className="mp-cajon-lista">
              {resuelta.operadores.map((o) => {
                const e = estadoOp(o);
                return (
                  <li key={o.id}>
                    <button
                      className={(e.activacion === "activado" ? "activado" : "") + (e.incapacitado ? " incapacitado" : "")}
                      disabled={!o.ficha}
                      onClick={() => setSel({ tipo: "op", id: o.id })}
                    >
                      <span className="mp-rival-op">
                        <strong>{o.nombre}</strong>
                        <span className="mp-naipe-marcas">
                          {marcasCortas(e).map((m) => <i key={m.id} style={{ background: m.color }}>{m.texto}</i>)}
                        </span>
                      </span>
                      <span className="tenue">{e.maximo ? `${e.restantes}/${e.maximo}` : ""}{e.activacion === "activado" ? " · activado" : ""}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {resuelta.apoyo.length > 0 && (
              <>
                <h3 className="mp-rival-subtitulo">Cartas en juego</h3>
                <ul className="mp-cajon-lista">
                  {resuelta.apoyo.map((c) => (
                    <li key={c.id}>
                      <button onClick={() => setSel({ tipo: "carta", id: c.id })}>
                        <strong>{c.titulo}</strong>
                        <span className="tenue">{etiquetaTipo(c.tipo)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
