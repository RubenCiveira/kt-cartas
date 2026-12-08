// Cabecera del visor: la fila de secciones de siempre (la misma que en la
// portada, con «Barajas» activa y de vuelta al índice) y, debajo, qué baraja
// hay abierta (y el salto rápido a otra) junto a los filtros,
// filtrar por tipo de carta y moverse por la baraja (índice y búsqueda). Qué se
// imprime se decide en el diálogo de imprimir; aquí no hay controles de
// selección. El filtro es solo visual.

import { etiquetaTipo } from "../data/tipos.js";
import Buscador from "./Buscador.jsx";
import { FilaPrincipal } from "./CabeceraPrincipal.jsx";
import SelectorBarajas from "./SelectorBarajas.jsx";

export default function BarraSuperior({
  mazoActivo,
  nombreMazo,
  iconoMazo,
  onMazo,
  onInicio,
  onOperadores,
  onPartidas,
  onMazosImpresion,
  mazosImpresion,
  tipos,
  filtro,
  onFiltro,
  cartas,
  visibles,
  seleccionadas,
  total,
  barajas,
  onIndice,
  onIr,
  onImprimir,
  hayFichas,
  onFichas,
  hayMiniaturas,
  onMiniaturas,
  // Bandas: «Crear banda» abre el diálogo vacío y cada banda guardada de esta
  // baraja, el mismo diálogo con su selección.
  hayCenitales,
  onCrearBanda,
  bandas = [],
  onBanda,
  // Solo cuando la baraja trae historial de erratas; `pendientes` es cuántas
  // cartas quedan por reimprimir según el registro de impresiones, y va en el
  // botón porque es el dato que hace mirar (o no) el diálogo.
  hayVersiones,
  pendientes,
  onVersiones,
  usuario,
  avatarUrl,
  onLogout,
}) {
  return (
    <header className="barra">
      <FilaPrincipal
        seccion="barajas"
        onBarajas={onInicio}
        onOperadores={onOperadores}
        onPartidas={onPartidas}
        onMazosImpresion={onMazosImpresion}
        mazosImpresion={mazosImpresion}
        usuario={usuario}
        avatarUrl={avatarUrl}
        onLogout={onLogout}
      />

      {/* Segundo nivel: dentro de «Barajas», qué baraja y qué cartas de ella.
          Va con un estilo más apagado que las pestañas de sección para que se
          lea como subordinado a ellas. */}
      <div className="barra-fila barra-baraja">
        <button className="btn btn-mini volver-indice" onClick={onInicio} title="Volver al índice de barajas">
          ‹<span className="larga"> Barajas</span>
        </button>
        <SelectorBarajas
          barajas={barajas}
          mazoActivo={mazoActivo}
          nombreMazo={nombreMazo}
          icono={iconoMazo}
          onMazo={onMazo}
          onInicio={onInicio}
        />
        {/* Multiselección: cada chip suma o resta su tipo; "Todas" es el estado
            en que no hay ninguno elegido, no un chip más que compita con ellos. */}
        <div className="chips chips-filtro" role="group" aria-label="Filtrar por tipo de carta">
          <button
            className={"chip" + (!filtro.length ? " activa" : "")}
            onClick={() => onFiltro([])}
          >
            Todas <em>{total}</em>
          </button>
          {tipos.map(({ id, n }) => (
            <button
              key={id}
              className={"chip" + (filtro.includes(id) ? " activa" : "")}
              aria-pressed={filtro.includes(id)}
              onClick={() =>
                onFiltro(filtro.includes(id) ? filtro.filter((t) => t !== id) : [...filtro, id])
              }
            >
              {etiquetaTipo(id)} <em>{n}</em>
            </button>
          ))}
        </div>
      </div>

      <div className="barra-fila acciones">
        {/* Dos grupos: lo que se hace con la baraja (verla, buscar, imprimirla)
            y, aparte y rotulado, las bandas del usuario sobre ella. */}
        <div className="grupo-acciones grupo-baraja" role="group" aria-label="Ver la baraja">
          <button className="btn btn-mini" onClick={onIndice} title="Ver todas las cartas de la baraja">
            ☰<span className="larga"> Índice</span>
          </button>
          {hayFichas && (
            <button className="btn btn-mini" onClick={onFichas} title="Ver las fichas de la baraja a tamaño real">
              ●<span className="larga"> Fichas</span>
            </button>
          )}
          {hayMiniaturas && (
            <button
              className="btn btn-mini"
              onClick={onMiniaturas}
              title="Imprimir una plancha con las fotos de miniatura para recortar"
            >
              ◈<span className="larga"> Miniaturas</span>
            </button>
          )}
          {hayVersiones && (
            <button
              className={"btn btn-mini" + (pendientes ? " btn-aviso" : "")}
              onClick={onVersiones}
              title="Ver qué cartas han cambiado y cuáles hay que reimprimir"
            >
              ⟳<span className="larga"> Actualizaciones</span>
              {pendientes > 0 && <em className="acento"> {pendientes}</em>}
            </button>
          )}
          <Buscador cartas={cartas} onIr={onIr} />
        </div>
        {hayCenitales && (
          <div className="grupo-acciones grupo-equipos" role="group" aria-label="Mis equipos de esta baraja">
            <span className="grupo-etiqueta">Mis equipos</span>
            <button
              className="btn btn-mini btn-crear-banda"
              onClick={onCrearBanda}
              title="Elegir agentes y nombres de esta baraja y guardarlos como banda (y, si quieres, imprimir sus fichas cenitales)"
            >
              ＋<span className="larga"> Crear banda</span>
            </button>
            {bandas.map((b) => (
              <button
                key={b.id}
                className="btn btn-mini btn-banda"
                onClick={() => onBanda(b)}
                title={`${b.nombre}: ${b.operadores.map((op) => op.nombre).join(", ")}`}
              >
                ◉ {b.nombre}
              </button>
            ))}
          </div>
        )}
        <div className="contador">
          <b className="acento">{seleccionadas}</b>
          <span className="larga"> de {total} para imprimir</span>
          <span className="corta">/{total}</span>
          {filtro.length > 0 && <span className="tenue larga"> · viendo {visibles}</span>}
        </div>
        <button className="btn btn-primario" onClick={onImprimir} disabled={!seleccionadas}>
          Imprimir…
        </button>
      </div>
    </header>
  );
}
