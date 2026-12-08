import MenuUsuario from "./MenuUsuario.jsx";

export default function CabeceraPrincipal({ children, ...props }) {
  return (
    <header className="barra portada-barra">
      <FilaPrincipal {...props}>{children}</FilaPrincipal>
    </header>
  );
}

// La fila de la marca, las pestañas de sección, los mazos y el usuario. Va
// suelta para que el visor de una baraja la ponga encima de sus propias filas
// (filtros, acciones) sin anidar un <header> en otro.
export function FilaPrincipal({
  seccion, onBarajas, onOperadores, onPartidas, onLiga = irALiga, onMazosImpresion, mazosImpresion = 0,
  usuario, avatarUrl, onLogout, children,
}) {
  return (
    <div className="barra-fila">
      <h1 className="portada-marca">KT Cartas</h1>
      <nav className="chips" aria-label="Secciones principales">
        <button className={"chip" + (seccion === "barajas" ? " activa" : "")} aria-current={seccion === "barajas" ? "page" : undefined} onClick={onBarajas}>
          Barajas
        </button>
        <button className={"chip" + (seccion === "operadores" ? " activa" : "")} aria-current={seccion === "operadores" ? "page" : undefined} onClick={onOperadores}>
          Mis operadores
        </button>
        {onPartidas && (
          <button className={"chip" + (seccion === "partidas" ? " activa" : "")} aria-current={seccion === "partidas" ? "page" : undefined} onClick={onPartidas}>
            Partidas
          </button>
        )}
        <button className={"chip" + (seccion === "liga" ? " activa" : "")} aria-current={seccion === "liga" ? "page" : undefined} onClick={onLiga}>
          Liga
        </button>
      </nav>
      {children}
      <div style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center" }}>
        {onMazosImpresion && (
          <button className="btn btn-mini" onClick={onMazosImpresion}>
            Mazos de impresión{mazosImpresion ? ` (${mazosImpresion})` : ""}
          </button>
        )}
        <MenuUsuario usuario={usuario} avatarUrl={avatarUrl} onLogout={onLogout} />
      </div>
    </div>
  );
}

// Sin callback, la liga se abre por el hash: `App` escucha `hashchange` y
// cambia de sección. Así las pantallas que pintan esta cabecera no necesitan
// saber nada de la liga.
function irALiga() {
  window.location.hash = "liga=calendario";
}
