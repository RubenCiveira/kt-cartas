// Estilos globales del visor. Se inyectan una vez desde App.jsx.
//
// Dos mundos conviven aquí: la PANTALLA (rejilla tipo dock, detalle) y la
// IMPRESIÓN (@media print), que oculta el visor y revela las hojas A4. Las
// cartas se pintan siempre a su tamaño real y se encogen en bloque con una
// escala, tanto en la miniatura como en la hoja: por eso lo que ves y lo que
// sale por la impresora son el mismo render.

export default `
/* Barlow y Barlow Condensed van empaquetadas (@fontsource, importadas en
   main.jsx). Cargarlas de Google Fonts mandaba la IP de cada visitante a
   Google sin base legal (RGPD; LG München, 2022). */

/* Registrada para que el efecto dock pueda interpolarse y animarse */
@property --z {
  syntax: '<number>';
  inherits: false;
  initial-value: 1;
}

:root {
  --fondo: #0E1420;
  --panel: #141C2B;
  --linea: #2B3A52;
  --texto: #C9D4E0;
  --tenue: #7C8DA3;
  --acento: #2FB8A6;
  /* Rojo para dark: el #B42318 de antes daba 2,6:1 sobre el panel, por debajo
     del 4,5:1 que pide la AA. Este da 6,1:1 y sigue leyéndose como rojo. */
  --error: #F97066;
  /* Superficies y texto que antes iban repetidos a mano por todo el fichero. */
  --control: #182233;       /* fondo de botones, chips, inputs y filas activas */
  --control-alto: #1d293c;  /* la misma superficie, un punto más arriba */
  --titulo: #EFE9DA;        /* hueso: títulos y nombres, como el papel de las cartas */
  --acento-hondo: #1F7A6D;  /* relleno del botón primario */
  --acento-velo: rgba(47, 184, 166, 0.12);
  --acento-brillo: rgba(47, 184, 166, 0.35);
  /* Movimiento: dos curvas y tres duraciones para todo el visor. Salida suave
     para lo que entra; muelle (con un pelín de rebote) para lo que se marca. */
  --curva: cubic-bezier(.22, .61, .36, 1);
  --curva-muelle: cubic-bezier(.34, 1.56, .64, 1);
  --t-rapido: .14s;
  --t-medio: .24s;
  --t-lento: .42s;
  /* Que los controles nativos (inputs, autorrelleno, scrollbars) se pinten en
     oscuro en vez de heredar el tema claro del sistema. */
  color-scheme: dark;
  --mini-esc: 0.72;
  --mini-ancho: calc(70mm * var(--mini-esc));
  --mini-alto: calc(121mm * var(--mini-esc));
}

/* El color de texto se hereda desde aquí. Sin él, todo lo que no lleve color
   propio —los <h1> y <p> de las pantallas de acceso— salía en el negro por
   defecto del navegador sobre el fondo oscuro: 1,2:1, ilegible. */
body { background: var(--fondo); color: var(--texto); margin: 0; }
/* Fondo de «pizarra de datos»: una retícula muy tenue y un halo del acento
   arriba. Solo en pantalla —la impresión fuerza blanco— y fija, para que no
   se desplace con la tira ni se note como patrón al hacer scroll. */
@media screen {
  body {
    background:
      radial-gradient(1200px 520px at 50% -180px, rgba(47, 184, 166, 0.07), transparent 70%),
      linear-gradient(rgba(201, 212, 224, 0.022) 1px, transparent 1px) 0 0 / 32px 32px,
      linear-gradient(90deg, rgba(201, 212, 224, 0.022) 1px, transparent 1px) 0 0 / 32px 32px,
      var(--fondo);
    background-attachment: fixed;
  }
}
::selection { background: var(--acento-brillo); color: var(--titulo); }

/* ---------- Panel ---------- */
/* La caja de las pantallas de acceso (login, verificación de email y solicitud
   de autorización). La clase se usaba en App.jsx pero no existía aquí, así que
   el formulario flotaba sobre el fondo sin caja ni separación. */
.panel {
  background: var(--panel);
  border: 1px solid var(--linea);
  border-radius: 12px;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
  box-sizing: border-box;
}
.panel h1 {
  margin: 0 0 4px;
  font-family: 'Barlow Condensed', sans-serif; font-size: 22px; font-weight: 700;
  letter-spacing: 0.1em; text-transform: uppercase; color: var(--titulo);
}
.panel p { line-height: 1.45; margin: 0 0 12px; }
.error { color: var(--error); }

/* ---------- Controles comunes ---------- */
input[type="text"], input[type="email"], input[type="password"], input[type="number"], select {
  background: var(--control); color: #DDE6F0; border: 1px solid var(--linea);
  border-radius: 6px; padding: 7px 9px; font-size: 14px; width: 100%;
  font-family: 'Barlow', sans-serif; box-sizing: border-box;
}
input[type="text"]:focus, input[type="email"]:focus, input[type="password"]:focus,
input[type="number"]:focus, select:focus { outline: 2px solid var(--acento); outline-offset: 0; }
label {
  display: block; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase;
  color: var(--tenue); margin: 10px 0 4px; font-family: 'Barlow Condensed', sans-serif;
}
.btn {
  background: var(--control); color: #DDE6F0; border: 1px solid var(--linea); border-radius: 6px;
  padding: 8px 12px; font-size: 13px; cursor: pointer;
  font-family: 'Barlow Condensed', sans-serif; letter-spacing: 0.05em; text-transform: uppercase;
}
.btn:hover { border-color: var(--acento); }
.btn-primario { background: var(--acento-hondo); border-color: var(--acento); }
.btn-mini { padding: 4px 10px; font-size: 11px; }
.btn-mini.activa { border-color: var(--acento); color: var(--acento); }
/* Hay cartas por reimprimir. Es un aviso, no un error: se resalta el borde y se
   deja el resto del botón igual, porque no urge nada. */
.btn-aviso { border-color: var(--acento); }
.btn:disabled { opacity: 0.45; cursor: not-allowed; }
.btn:disabled:hover { border-color: var(--linea); }
.btn.ancho { width: 100%; margin-top: 12px; }
.btn-peligro { border-color: var(--error); color: var(--error); }
.btn-peligro:hover:not(:disabled) { background: rgba(249, 112, 102, 0.12); border-color: var(--error); }
/* Botón con aspecto de enlace: abre diálogos (la política) sin navegar. */
.enlace {
  background: none; border: 0; padding: 0; cursor: pointer; font: inherit;
  color: var(--acento); text-decoration: underline;
}
.modal h3 {
  font-family: 'Barlow Condensed', sans-serif; font-weight: 600; font-size: 14px;
  letter-spacing: 0.06em; text-transform: uppercase; color: var(--titulo); margin: 18px 0 0;
}
.modal ul.parrafo { padding-left: 18px; }
.modal ul.parrafo li + li { margin-top: 6px; }
.modal a { color: var(--acento); }
.check-linea {
  display: flex; align-items: center; gap: 8px; color: var(--texto);
  font-size: 13px; cursor: pointer; margin: 0; text-transform: none;
  letter-spacing: 0; font-family: 'Barlow', sans-serif;
}
.acento { color: var(--acento); }
.tenue { color: var(--tenue); }

/* ---------- Barra superior ---------- */
/* Columna flexible: la barra ocupa lo que necesite y la tira se queda con el
   resto exacto. Antes la tira restaba a mano la altura de la barra (150px en
   móvil, 190px en escritorio); en cuanto la barra crecía un poco, la suma
   pasaba de la pantalla y quedaba una franja vacía bajo la carta. */
.app-visor { min-height: 100dvh; display: flex; flex-direction: column; font-family: 'Barlow', sans-serif; }
/* Con sitio de sobra, el índice no tapa la tira: le abre hueco a la izquierda.
   En pantallas estrechas vuelve a ser un cajón que se superpone. */
@media (min-width: 900px) {
  .app-visor.con-indice { padding-left: 290px; }
  /* El detalle tampoco se come el índice: arranca a su derecha, de modo que
     se puede saltar de carta en carta sin cerrar nada. */
  .detalle.con-indice { left: 290px; }
}
.barra {
  position: sticky; top: 0; z-index: 20; background: rgba(14, 20, 32, 0.94);
  backdrop-filter: blur(8px); border-bottom: 1px solid var(--linea);
  padding: 10px 16px 8px; display: grid; gap: 8px;
}
/* min-width:0 en las filas y en los chips: sin él, un hijo de grid/flex se
   niega a encoger por debajo de su contenido y la página entera acaba con
   scroll horizontal en pantallas estrechas. */
.barra-fila { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; min-width: 0; }
.chips { display: flex; gap: 6px; overflow-x: auto; flex-wrap: nowrap; scrollbar-width: thin; min-width: 0; }
.chips::-webkit-scrollbar { height: 4px; }
.chips::-webkit-scrollbar-thumb { background: var(--linea); }

/* ---------- Selector de baraja (popup anidado) ---------- */
.selector { position: relative; min-width: 0; }
.selector-boton {
  display: flex; align-items: center; gap: 9px; cursor: pointer; max-width: 320px;
  background: var(--control); border: 1px solid var(--linea); border-radius: 8px;
  padding: 4px 10px 4px 6px; color: var(--titulo);
  font-family: 'Barlow Condensed', sans-serif; font-size: 15px;
  letter-spacing: 0.04em; text-transform: uppercase;
}
.selector-boton:hover, .selector-boton[aria-expanded="true"] { border-color: var(--acento); }
.selector-boton img { width: 26px; height: 26px; object-fit: contain; flex: 0 0 auto; }
.selector-nombre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.selector-flecha { color: var(--tenue); font-size: 11px; flex: 0 0 auto; }

.selector-popup {
  position: absolute; left: 0; top: calc(100% + 8px); z-index: 35;
  width: min(330px, calc(100vw - 32px));
  background: var(--panel); border: 1px solid var(--linea); border-radius: 10px;
  box-shadow: 0 16px 34px rgba(0, 0, 0, 0.5); overflow: hidden;
}
.selector-inicio {
  display: block; width: 100%; text-align: left; cursor: pointer;
  background: transparent; border: 0; border-bottom: 1px solid var(--linea);
  padding: 9px 12px; color: var(--texto);
  font-family: 'Barlow Condensed', sans-serif; font-size: 12px;
  letter-spacing: 0.08em; text-transform: uppercase;
}
.selector-inicio:hover { background: var(--control); color: var(--acento); }
/* Tope de altura: con muchas facciones el popup se comería la pantalla. */
.selector-cuerpo { max-height: min(60vh, 460px); overflow-y: auto; padding: 4px 0 6px; }
.selector-cuerpo details { border-bottom: 1px solid rgba(43, 58, 82, 0.5); }
.selector-cuerpo details:last-child { border-bottom: 0; }
.selector-cuerpo summary {
  cursor: pointer; padding: 7px 12px; list-style: none;
  font-family: 'Barlow Condensed', sans-serif; font-size: 12px; font-weight: 600;
  letter-spacing: 0.1em; text-transform: uppercase; color: var(--acento);
  display: flex; align-items: center; gap: 6px;
}
.selector-cuerpo summary::-webkit-details-marker { display: none; }
.selector-cuerpo summary::before {
  content: "▸"; font-size: 10px; color: var(--tenue);
  transition: transform .15s ease; display: inline-block;
}
.selector-cuerpo details[open] > summary::before { transform: rotate(90deg); }
.selector-cuerpo summary:hover { background: var(--control); }
.selector-cuerpo summary em { font-style: normal; color: var(--tenue); margin-left: auto; }
.selector-cuerpo ul { margin: 0 0 6px; padding: 0; list-style: none; }
.selector-cuerpo li button {
  display: flex; align-items: center; gap: 8px; width: 100%; text-align: left;
  cursor: pointer; background: transparent; border: 0;
  border-left: 2px solid transparent; padding: 5px 12px 5px 16px;
  color: var(--texto); font-size: 13px; font-family: 'Barlow', sans-serif;
}
.selector-cuerpo li button img { width: 22px; height: 22px; object-fit: contain; opacity: 0.6; flex: 0 0 auto; }
.selector-item-nombre { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.selector-cuerpo li button em { font-style: normal; color: var(--tenue); font-size: 11px; }
.selector-cuerpo li button:hover { background: var(--control); border-left-color: var(--linea); }
.selector-cuerpo li button:hover img { opacity: 1; }
.selector-cuerpo li button.activa {
  color: var(--acento); border-left-color: var(--acento); background: var(--control);
}
.selector-cuerpo li button.activa img { opacity: 1; }

/* ---------- Portada (índice de barajas) ---------- */
.portada { min-height: 100dvh; font-family: 'Barlow', sans-serif; }
.portada-barra { display: block; }
.portada-marca {
  margin: 0; color: var(--titulo); font-family: 'Barlow Condensed', sans-serif;
  font-size: 20px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase;
}
.portada-cuerpo { max-width: 1100px; margin: 0 auto; padding: 20px 16px 48px; }
.portada-grupos { margin-bottom: 26px; }
.portada-grupo { margin-bottom: 34px; }
.portada-grupo-titulo { margin-bottom: 12px; }
.portada-grupo-titulo h2 {
  margin: 0; color: var(--acento); font-family: 'Barlow Condensed', sans-serif;
  font-size: 15px; letter-spacing: 0.12em; text-transform: uppercase;
}
.portada-grupo-titulo p { margin: 3px 0 0; font-size: 13px; }
.portada-rejilla {
  display: grid; gap: 12px;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
}
.portada-baraja {
  display: flex; align-items: center; gap: 12px; text-align: left; cursor: pointer;
  background: var(--panel); border: 1px solid var(--linea); border-radius: 10px;
  padding: 12px; color: var(--texto); font-family: 'Barlow', sans-serif;
  transition: border-color .15s ease, transform .15s ease;
}
.portada-baraja:hover { border-color: var(--acento); transform: translateY(-2px); }
.portada-baraja-icono { flex: 0 0 auto; display: grid; place-items: center; width: 48px; height: 48px; }
.portada-baraja-icono img { width: 48px; height: 48px; object-fit: contain; }
.portada-baraja-texto { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.portada-baraja-texto strong {
  color: var(--titulo); font-family: 'Barlow Condensed', sans-serif; font-size: 16px;
  letter-spacing: 0.04em; text-transform: uppercase;
}
.portada-baraja-texto > span { font-size: 12px; }
.portada-baraja-tipos {
  color: var(--tenue); font-family: 'Barlow Condensed', sans-serif;
  font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; opacity: 0.75;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

.chip {
  flex: 0 0 auto; cursor: pointer; background: var(--control); border: 1px solid var(--linea);
  border-radius: 999px; padding: 4px 11px; color: var(--tenue); font-size: 12px;
  font-family: 'Barlow Condensed', sans-serif; letter-spacing: 0.05em;
  text-transform: uppercase; white-space: nowrap;
}
.chip em { font-style: normal; opacity: 0.6; margin-left: 3px; }
.chip:hover { border-color: var(--acento); }
.chip.activa { border-color: var(--acento); color: var(--acento); background: var(--acento-velo); }
.chip.activa::before { content: "✓ "; }

/* Fila de la baraja abierta: selector y filtros, un nivel por debajo de las
   pestañas de sección. Los chips de filtro no llevan fondo ni borde en reposo
   y son más pequeños, para no competir con «Barajas · Mis operadores…». */
.barra-baraja { padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.06); }
.barra-baraja .selector-boton { font-size: 14px; padding: 2px 9px 2px 5px; background: transparent; }
.barra-baraja .selector-boton img { width: 22px; height: 22px; }
.barra-baraja .volver-indice { flex: 0 0 auto; }
.chips-filtro { gap: 2px; }
.chips-filtro .chip {
  background: transparent; border-color: transparent; border-radius: 6px;
  padding: 3px 8px; font-size: 11px; opacity: 0.85;
}
.chips-filtro .chip:hover { border-color: transparent; color: var(--titulo); opacity: 1; }
.chips-filtro .chip.activa {
  background: rgba(47, 184, 166, 0.10); border-color: transparent; opacity: 1;
}
.chips-filtro .chip.activa::before { content: none; }

.barra-fila.acciones { justify-content: flex-start; }
.contador { color: var(--tenue); font-size: 12px; white-space: nowrap; margin-left: auto; }
.corta { display: none; }

.usuario-menu { position: relative; flex: 0 0 auto; }
.usuario-boton {
  display: flex; align-items: center; gap: 7px; cursor: pointer;
  background: var(--control); border: 1px solid var(--linea); border-radius: 999px;
  color: var(--texto); padding: 3px 9px 3px 3px;
  font-family: 'Barlow Condensed', sans-serif; font-size: 12px;
  letter-spacing: 0.05em; text-transform: uppercase; max-width: 210px;
}
.usuario-boton:hover, .usuario-boton[aria-expanded="true"] { border-color: var(--acento); }
.usuario-boton img { width: 28px; height: 28px; border-radius: 999px; display: block; }
.usuario-boton span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.usuario-popup {
  position: absolute; right: 0; top: calc(100% + 8px); z-index: 35; width: min(280px, calc(100vw - 32px));
  padding: 12px; background: var(--panel); border: 1px solid var(--linea); border-radius: 10px;
  box-shadow: 0 16px 34px rgba(0, 0, 0, 0.5);
}
.usuario-resumen { display: flex; align-items: center; gap: 10px; min-width: 0; }
.usuario-resumen img { width: 40px; height: 40px; border-radius: 999px; flex: 0 0 auto; }
.usuario-resumen div { min-width: 0; }
.usuario-resumen strong, .usuario-resumen span { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.usuario-resumen strong { color: var(--titulo); font-size: 14px; }
.usuario-resumen span { color: var(--tenue); font-size: 12px; margin-top: 2px; }

/* ---------- Buscador ---------- */
.buscador { position: relative; flex: 1 1 200px; max-width: 340px; min-width: 0; }
.buscador input {
  width: 100%; box-sizing: border-box;
  background: var(--control); color: #DDE6F0; border: 1px solid var(--linea);
  border-radius: 6px; padding: 5px 10px; font-size: 13px;
  font-family: 'Barlow', sans-serif;
}
.buscador input::placeholder { color: var(--tenue); }
.buscador input:focus { outline: 2px solid var(--acento); outline-offset: 0; }
.sugerencias {
  position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 30;
  margin: 0; padding: 4px; list-style: none;
  background: var(--panel); border: 1px solid var(--linea); border-radius: 8px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
  max-height: 46vh; overflow-y: auto;
}
.sugerencias li { margin: 0; }
.sugerencias button {
  display: flex; align-items: baseline; gap: 8px; width: 100%; text-align: left;
  background: transparent; border: 0; border-radius: 5px; cursor: pointer;
  padding: 6px 8px; color: var(--texto); font-size: 13px; font-family: 'Barlow', sans-serif;
}
.sugerencias button.activa { background: var(--control); }
.sugerencias .nombre { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sugerencias .tipo, .sugerencias .donde {
  flex: 0 0 auto; font-size: 11px; color: var(--tenue);
  font-family: 'Barlow Condensed', sans-serif; letter-spacing: 0.05em; text-transform: uppercase;
}
.sugerencias .donde { color: var(--acento); opacity: 0.8; }
.sugerencias .vacio { padding: 8px; color: var(--tenue); font-size: 13px; }

/* ---------- Índice (barra lateral) ---------- */
.indice {
  position: fixed; top: 0; left: 0; bottom: 0; z-index: 45; width: 290px;
  display: flex; flex-direction: column;
  background: var(--panel); border-right: 1px solid var(--linea);
  box-shadow: 8px 0 28px rgba(0, 0, 0, 0.45);
}
.indice-barra {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 10px 12px; border-bottom: 1px solid var(--linea);
}
.indice-titulo { display: flex; flex-direction: column; min-width: 0; }
.indice-titulo strong {
  font-family: 'Barlow Condensed', sans-serif; font-size: 15px; letter-spacing: 0.05em;
  text-transform: uppercase; color: var(--titulo);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.indice-titulo span { color: var(--tenue); font-size: 11px; }

.indice-cuerpo { flex: 1; overflow-y: auto; padding: 6px 0 24px; }
.indice-cuerpo details { border-bottom: 1px solid rgba(43, 58, 82, 0.5); }
.indice-cuerpo summary {
  cursor: pointer; padding: 8px 12px; list-style: none;
  font-family: 'Barlow Condensed', sans-serif; font-size: 12px; font-weight: 600;
  letter-spacing: 0.1em; text-transform: uppercase; color: var(--acento);
  display: flex; align-items: center; gap: 6px;
}
.indice-cuerpo summary::-webkit-details-marker { display: none; }
/* El triángulo lo ponemos nosotros para que gire al abrir */
.indice-cuerpo summary::before {
  content: "▸"; font-size: 10px; color: var(--tenue);
  transition: transform .15s ease; display: inline-block;
}
.indice-cuerpo details[open] > summary::before { transform: rotate(90deg); }
.indice-cuerpo summary:hover { background: var(--control); }
.indice-cuerpo summary em { font-style: normal; color: var(--tenue); margin-left: auto; }
.indice-cuerpo ul { margin: 0 0 6px; padding: 0; list-style: none; }
.indice-cuerpo li button {
  display: block; width: 100%; text-align: left; cursor: pointer;
  background: transparent; border: 0; border-left: 2px solid transparent;
  padding: 5px 12px 5px 26px; color: var(--texto); font-size: 13px;
  font-family: 'Barlow', sans-serif;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.indice-cuerpo li button:hover { background: var(--control); border-left-color: var(--linea); }
.indice-cuerpo li button.activa {
  color: var(--acento); border-left-color: var(--acento); background: var(--control);
}

@media (max-width: 760px) {
  .indice { width: min(86vw, 320px); }
  .indice-cuerpo { padding-bottom: 32px; }
}

/* ---------- La tira de cartas ---------- */
/* Una sola fila, siempre: el dock necesita un eje. */
.rejilla {
  position: relative;
  display: flex; flex-wrap: nowrap; align-items: center;
  overflow-x: auto; overscroll-behavior-x: contain;
  /* El relleno lateral absorbe el empuje del dock: al ampliarse una carta, las
     de su izquierda se apartan hacia fuera y sin holgura se comerían el borde. */
  gap: 18px; padding: 0 90px;
  /* Sin min-height: se queda con el hueco que deje la barra, sea el que sea.
     Tampoco lleva min-height:0, para que en una pantalla muy baja la carta no
     se recorte: antes de eso preferimos que la página haga scroll, y para eso
     la barra es sticky. */
  flex: 1;
}
.rejilla::-webkit-scrollbar { height: 6px; }
.rejilla::-webkit-scrollbar-thumb { background: var(--linea); border-radius: 3px; }

.mini {
  position: relative; flex: 0 0 auto; --z: 1;
  transform: scale(var(--z));
  transition: --z .2s ease, transform .2s ease, opacity .2s ease;
}
/* Mientras el dock manda, el transform lo escribe rAF cuadro a cuadro: una
   transición encima solo añadiría retardo. Al soltar sí se vuelve con calma. */
.rejilla.dock .mini { transition: opacity .2s ease; }
.rejilla.dock.reposo .mini { transition: transform .28s cubic-bezier(.22,.61,.36,1), opacity .2s ease; }

.mini-abrir {
  display: block; padding: 0; background: transparent; cursor: pointer; line-height: 0;
  border: 2px solid var(--linea); border-radius: 7px; overflow: hidden;
  opacity: 0.45; filter: grayscale(0.65);
}
.mini.marcada .mini-abrir { opacity: 1; filter: none; border-color: var(--acento); }
.mini-abrir:hover { border-color: var(--acento); }
.mini-lienzo { width: var(--mini-ancho); height: var(--mini-alto); overflow: hidden; }
.mini-lienzo > * { transform: scale(var(--mini-esc)); transform-origin: top left; }
.mini.apaisada .mini-lienzo { width: var(--mini-alto); height: var(--mini-ancho); }
.mini-marca {
  position: absolute; top: 5px; right: 5px; width: 22px; height: 22px; cursor: pointer;
  border-radius: 5px; background: rgba(14, 20, 32, 0.85); border: 1px solid var(--linea);
  color: var(--acento); font-size: 13px; line-height: 1; text-align: center; padding: 0;
}
.mini.marcada .mini-marca { border-color: var(--acento); }
.mini-marca:hover { border-color: var(--acento); background: var(--fondo); }

/* La carta apuntada pasa a color y por delante; el tamaño lo pone el dock. */
@media (hover: hover) and (pointer: fine) {
  .rejilla .mini:hover { z-index: 3; }
  .rejilla .mini:hover .mini-abrir { opacity: 1; filter: none; border-color: var(--acento); }
}

/* El imán del carrusel es cosa del dedo, no del ancho de pantalla: con ratón
   pelearía contra el dock, así que se activa por tipo de puntero. El relleno
   lateral es lo que permite que la primera y la última carta lleguen al centro,
   y se calcula con el lado largo (el ancho de una ficha apaisada). */
@media (pointer: coarse) {
  .rejilla {
    scroll-snap-type: x mandatory; scroll-padding: 0 50%;
    padding: 0 max(16px, calc(50vw - var(--mini-alto) / 2));
  }
  .mini { scroll-snap-align: center; }
}

/* En táctil no hay puntero al que seguir: la carta en foco es la centrada, y
   quien la mueve es el propio gesto de desplazar la tira. Sin soporte de
   scroll-driven animations las cartas se quedan planas y el carrusel sigue
   funcionando igual. */
@media (max-width: 760px) {
  /* La carta ocupa ~60 % del ancho: se lee, y aun así asoman las vecinas, que
     es lo que convierte la tira en un carrusel y no en un pase de diapositivas. */
  :root { --mini-esc: 0.78; }

  /* La cabecera se comprime: los textos largos ceden su sitio a las versiones
     cortas y el nombre de la baraja se queda con el ancho que sobre. */
  .barra { padding: 8px 12px 6px; gap: 6px; }
  .selector { flex: 1 1 auto; }
  .selector-boton { max-width: 100%; width: 100%; }
  .barra-fila.acciones { flex-wrap: wrap; gap: 8px; row-gap: 6px; }
  .barra-fila.acciones .btn { padding: 4px 8px; flex: 0 0 auto; }
  .grupo-baraja { flex-wrap: nowrap; }
  /* En móvil «Mis equipos» baja a su propia línea y se desliza si no cabe. */
  .grupo-equipos { order: 10; flex: 1 0 100%; flex-wrap: nowrap; overflow-x: auto; }
  .contador { font-size: 12px; }
  .larga { display: none; }
  .corta { display: inline; }

  @supports (animation-timeline: view()) {
    .mini {
      animation: foco linear both;
      animation-timeline: view(inline);
      animation-range: entry 10% exit 90%;
    }
    .mini-abrir { opacity: 1; filter: none; }
    .mini:not(.marcada) .mini-abrir { opacity: 0.55; filter: grayscale(0.5); }
  }
  @keyframes foco {
    0%, 100% { --z: 0.78; opacity: 0.45; }
    45%, 55% { --z: 1; opacity: 1; }
  }
}

@media (prefers-reduced-motion: reduce) {
  .mini { animation: none !important; transition: none; --z: 1 !important; opacity: 1 !important; }
}

/* ---------- Detalle ---------- */
.detalle {
  position: fixed; inset: 0; z-index: 50; background: rgba(6, 10, 18, 0.93);
  display: grid; grid-template-columns: 56px 1fr 56px; grid-template-rows: auto 1fr;
  align-items: center;
}
.detalle-barra {
  grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between;
  gap: 12px; flex-wrap: wrap; padding: 10px 14px; border-bottom: 1px solid var(--linea);
  background: var(--fondo); align-self: start;
}
.detalle-titulo { display: flex; align-items: baseline; gap: 10px; min-width: 0; }
.detalle-titulo strong {
  font-family: 'Barlow Condensed', sans-serif; font-size: 18px; letter-spacing: 0.05em;
  text-transform: uppercase; color: var(--titulo);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.detalle-titulo span { color: var(--tenue); font-size: 12px; white-space: nowrap; }
.detalle-acciones { display: flex; gap: 6px; flex-wrap: wrap; }
.detalle-lienzo { grid-column: 2; display: grid; place-items: center; overflow: hidden; height: 100%; }
.detalle-carta { transform-origin: center; }
.detalle-nav {
  background: transparent; border: none; color: var(--tenue); cursor: pointer;
  font-size: 40px; line-height: 1; padding: 0; align-self: center;
}
.detalle-nav:hover { color: var(--acento); }
.detalle-nav.izq { grid-column: 1; grid-row: 2; }
.detalle-nav.der { grid-column: 3; grid-row: 2; }

@media (max-width: 760px) {
  .detalle { grid-template-columns: 40px 1fr 40px; }
  .detalle-nav { font-size: 30px; }
  .detalle-titulo strong { font-size: 15px; }
}

/* La miniatura se convierte en la carta grande, en vez de aparecer un modal
   encima. Sin soporte, la transición es un fundido normal. */
@view-transition { navigation: none; }
::view-transition-old(carta), ::view-transition-new(carta) { animation-duration: 0.28s; }

/* ---------- Modal de impresión ---------- */
.modal-fondo {
  position: fixed; inset: 0; background: rgba(6, 10, 18, 0.72);
  display: grid; place-items: center; padding: 24px; z-index: 60;
}
.modal {
  background: var(--panel); border: 1px solid var(--linea); border-radius: 12px;
  padding: 20px 22px; max-width: 620px; width: 100%; max-height: 82vh; overflow-y: auto;
}
.modal-cabecera { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.modal-cabecera h2 {
  font-family: 'Barlow Condensed', sans-serif; font-weight: 700; font-size: 19px;
  letter-spacing: 0.06em; text-transform: uppercase; color: var(--titulo); margin: 0;
}
.modal-opciones { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: end; margin-top: 14px; }
.modal-pie {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-top: 16px;
}
.resumen { color: var(--tenue); font-size: 12px; line-height: 1.4; }
.parrafo { color: var(--texto); font-size: 13px; line-height: 1.5; margin: 12px 0 0; }
.parrafo.tenue { color: var(--tenue); font-size: 12px; }
.aviso-filtro {
  margin: 14px 0 0; padding: 9px 11px; border-radius: 8px; font-size: 12px; line-height: 1.5;
  color: #E0C77A; background: rgba(224, 168, 60, 0.09); border: 1px solid rgba(224, 168, 60, 0.35);
}
.modal.ancho { max-width: 780px; }
.caja-seleccion {
  background: var(--fondo); border: 1px solid var(--linea); border-radius: 8px;
  padding: 8px; max-height: 40vh; overflow-y: auto;
}
.fila-sel {
  display: flex; align-items: center; gap: 8px; cursor: pointer; color: var(--texto);
  font-size: 13px; padding: 5px 8px; border-radius: 6px;
  border: 1px solid transparent; opacity: 0.5;
}
.fila-sel.activa { opacity: 1; background: var(--control); border-color: var(--linea); }
.fila-sel:hover { border-color: var(--acento); }
.fila-sel input { width: auto; }
.fila-sel .nombre { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Fila de aviso del diálogo de miniaturas: una unidad sin foto del modo que se
   ha pedido (p.ej. blanco y negro), que solo trae a color. */
.aviso-fila {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  padding: 6px 8px; margin: 2px 0; border-radius: 6px; font-size: 12px;
  color: #E0C77A; background: rgba(224, 168, 60, 0.09); border: 1px solid rgba(224, 168, 60, 0.35);
}
.aviso-fila .nombre { flex: 1 1 auto; min-width: 120px; }
/* Elegir, por unidad, cuál de sus fotos entra en la plancha (segundo paso). */
.miniaturas-opciones { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 10px; }
.miniatura-opcion {
  position: relative; padding: 0; background: transparent; cursor: pointer; line-height: 0;
  border: 2px solid var(--linea); border-radius: 6px; overflow: hidden; opacity: 0.55;
}
.miniatura-opcion.activa { opacity: 1; border-color: var(--acento); }
.miniatura-opcion img { display: block; width: 60px; height: 78px; object-fit: contain; background: #FFFFFF; }
.rejilla-sel { display: flex; flex-wrap: wrap; gap: 8px; }
.sel-carta {
  position: relative; padding: 0; background: transparent; cursor: pointer; line-height: 0;
  border: 2px solid var(--linea); border-radius: 6px; overflow: hidden;
  opacity: 0.4; filter: grayscale(0.6);
}
.sel-carta.activa { opacity: 1; filter: none; border-color: var(--acento); }
.sel-carta:hover { border-color: var(--acento); }
.sel-lienzo { width: calc(70mm * 0.36); height: calc(121mm * 0.36); overflow: hidden; }
.sel-lienzo > * { transform: scale(0.36); transform-origin: top left; }
.sel-carta.apaisada .sel-lienzo { width: calc(121mm * 0.36); height: calc(70mm * 0.36); }
/* Una hoja A5 en la rejilla de selección: mucho más reducida que una carta, o
   dos filas no caben en la caja. No se lee, y no hace falta: para leerla está
   la ampliación del visor. */
.sel-carta.sel-a5 .sel-lienzo { width: calc(140mm * 0.18); height: calc(198mm * 0.18); }
.sel-carta.sel-a5 .sel-lienzo > * { transform: scale(0.18); }
.sel-marca {
  position: absolute; top: 3px; right: 3px; width: 16px; height: 16px;
  border-radius: 4px; background: rgba(14, 20, 32, 0.8); border: 1px solid var(--linea);
  color: var(--acento); font-size: 11px; line-height: 14px; text-align: center;
}
.sel-carta.activa .sel-marca { border-color: var(--acento); }

/* Comparador de versiones (viewer/DialogoVersiones.jsx): la carta de antes y la
   de ahora, una al lado de la otra. Las dos van a la misma escala y sin
   recortar: lo que se está haciendo es cotejarlas contra el papel que tienes en
   la mano, así que encoger una respecto a la otra o cortar la que sobra dejaría
   de valer. Si no caben a lo ancho, la fila se desplaza. */
.comparador { padding: 10px 4px; border-bottom: 1px solid var(--linea); }
.comparador:last-child { border-bottom: none; }
.comparador-cabecera {
  display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between;
  gap: 8px; margin-bottom: 8px; font-size: 13px;
}
.comparador-cabecera .tenue { font-size: 12px; }
.comparador-par { display: flex; gap: 14px; overflow-x: auto; padding-bottom: 4px; }
.comparador-par figure { margin: 0; flex: 0 0 auto; }
.comparador-par figcaption {
  font-size: 11px; margin-bottom: 4px; letter-spacing: 0.04em; text-transform: uppercase;
}
.comparador-lienzo {
  overflow: hidden; line-height: 0; border-radius: 4px; border: 1px solid var(--linea);
  background: #FFFFFF;
}
/* Una baja de la que no queda copia: se borró del JSON en vez de marcarla. Ocupa
   el hueco de una carta para que la fila no se descuadre. */
.baja-sin-carta {
  width: calc(70mm * 0.5); height: calc(121mm * 0.5);
  display: grid; place-items: center; padding: 10px; text-align: center;
  border: 1px dashed var(--linea); border-radius: 4px;
  color: var(--tenue); font-size: 12px; line-height: 1.4;
}

/* Calibración de impresora: va dentro del diálogo, encuadrada, porque es un
   ajuste de la máquina y no de la tirada; leerlo como bloque aparte evita
   confundirlo con lo que sí cambia de una impresión a otra. */
.calibracion {
  margin-top: 14px; padding: 10px 12px; border-radius: 8px;
  background: var(--fondo); border: 1px solid var(--linea);
}
.calibracion-fila {
  display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end;
}
.calibracion-fila + .calibracion-fila { margin-top: 10px; }
/* Un desvío son dos dígitos y un decimal; un campo del ancho del nombre solo
   sirve para desequilibrar la fila. Lo justo para "-12,5" y su flechita. */
.campo-mm { width: 86px; flex: none; }
.campo-mm label { white-space: nowrap; }

.lista-ayuda { margin: 14px 0 0; display: grid; gap: 10px; }
.lista-ayuda dt {
  font-family: 'Barlow Condensed', sans-serif; font-size: 12px;
  letter-spacing: 0.08em; text-transform: uppercase; color: var(--acento);
}
.lista-ayuda dd { margin: 2px 0 0; color: var(--texto); font-size: 13px; line-height: 1.45; }

/* ---------- Mazos de impresión ---------- */
/* Dos columnas: la lista de mazos, estrecha y fija, y las cartas del abierto.
   En móvil se apilan, porque una lista de 240 px al lado de miniaturas no deja
   sitio para ninguna de las dos. */
.mazos-cuerpo { display: flex; gap: 16px; padding: 16px; align-items: flex-start; }
.mazos-lista {
  width: 240px; flex: none; display: flex; flex-direction: column; gap: 6px;
}
.mazos-detalle { flex: 1; min-width: 0; }
.mazos-nuevo { display: flex; gap: 6px; align-items: center; margin-bottom: 6px; }
.mazos-nuevo input { flex: 1; min-width: 0; }
.mazo-fila {
  display: flex; align-items: center; gap: 8px; width: 100%; text-align: left;
  background: var(--control); color: var(--texto); border: 1px solid var(--linea);
  border-radius: 6px; padding: 8px 10px; font-size: 13px; cursor: pointer;
  font-family: 'Barlow', sans-serif;
}
.mazo-fila:hover { border-color: var(--acento); }
.mazo-fila.activa { border-color: var(--acento); background: var(--control-alto); }
.mazo-fila .nombre { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mazos-cabecera { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 6px; }
.mazo-nombre { flex: 1; min-width: 160px; }
.mazo-carta { display: flex; flex-direction: column; gap: 4px; }
.mazo-carta-pie {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  font-size: 11px; max-width: calc(70mm * 0.36);
}
.mazo-carta-pie .tenue { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Una referencia que ya no resuelve: se enseña el hueco con su id, para poder
   quitarla a sabiendas de cuál era. */
.mazo-huerfana {
  width: 100%; height: 100%; display: flex; flex-direction: column; gap: 4px;
  align-items: center; justify-content: center; text-align: center; padding: 8px;
  background: #141c2b; color: var(--texto); font-size: 11px; line-height: 1.3;
  box-sizing: border-box;
}
@media (max-width: 720px) {
  .mazos-cuerpo { flex-direction: column; }
  .mazos-lista { width: 100%; }
}

/* ---------- Resúmenes (pantalla) ---------- */
/* La previsualización es la hoja de verdad reducida al 55%: lo que se ve es lo
   que sale por la impresora, sin una maquetación paralela que mantener. Van en
   fila y de dos en dos, como caen sobre el A4 apaisado. */
.resumenes-cuerpo {
  padding: 16px; display: flex; flex-wrap: wrap; gap: 18px;
  align-items: flex-start; justify-content: center; overflow: auto;
}
.resumen-item { border: 2px solid var(--linea); border-radius: 8px; padding: 10px; opacity: 0.55; }
.resumen-item.activa { opacity: 1; border-color: var(--acento); }
.resumen-marca {
  display: flex; align-items: center; gap: 8px; cursor: pointer;
  color: var(--texto); font-size: 13px; margin-bottom: 8px;
}
.resumen-marca input { width: auto; }
.resumen-lienzo {
  width: calc(140mm * 0.55); height: calc(198mm * 0.55); overflow: hidden; line-height: 0;
  display: block; padding: 0; border: none; background: none; cursor: zoom-in;
}
.resumen-lienzo > * { transform: scale(0.55); transform-origin: top left; }
.resumenes-nota { padding: 0 16px 20px; text-align: center; font-size: 12px; }

/* ---------- Ampliación (leer una hoja o ver las fichas sin imprimir) ---------- */
/* El desplazamiento es del fondo, no de una caja interior: así la barra de
   cierre puede quedarse pegada arriba y el gesto es el de una página normal.
   El ancho se topa antes de llenar un monitor entero; una hoja A5 estirada a
   1400 px se lee peor, no mejor, y obliga a mover la vista en horizontal. */
.ampliacion {
  position: fixed; inset: 0; z-index: 70; overflow-y: auto; overscroll-behavior: contain;
  background: rgba(6, 10, 18, 0.88); padding-bottom: 40px;
}
.ampliacion-caja { width: min(100%, 860px); margin: 0 auto; padding: 0 12px; }
.ampliacion-barra {
  position: sticky; top: 0; z-index: 1; display: flex; align-items: center;
  justify-content: space-between; gap: 12px; padding: 10px 0;
  background: rgba(6, 10, 18, 0.92); color: var(--texto); font-size: 14px;
}
.ampliacion-lienzo { overflow: hidden; line-height: 0; border-radius: 6px; }
/* El max-content no es cosmético: la hoja de dentro mide 140 mm y el
   envoltorio se mide para sacar la escala. Como bloque se estiraría al ancho
   del lienzo y la escala saldría siempre 1. */
.ampliacion-lienzo > * { transform-origin: top left; width: max-content; }
.ampliacion-papel { background: #FFFFFF; border-radius: 6px; padding: 10px; }
.ampliacion-nota { margin: 12px 0 0; font-size: 12px; line-height: 1.5; text-align: center; }

/* ---------- Hoja de fichas ---------- */
/* Fuera de @media print porque la misma plancha se mira en pantalla desde la
   ampliación. Aquí no hay escala que valga: cada pieza mide en mm lo que mide
   sobre la mesa, por eso no cuelga de --esc como las cartas. */
.etiqueta-hoja {
  font-family: 'Barlow Condensed', sans-serif; font-size: 2.8mm; letter-spacing: 0.06em;
  text-transform: uppercase; color: #999; margin: 0 0 1.4mm; text-align: center;
}
.rejilla-fichas {
  display: flex; flex-wrap: wrap; align-content: start;
  gap: 2mm; justify-content: center;
}
.ficha-corte {
  outline: 0.2mm dashed #999;
  display: grid; place-items: center; overflow: hidden;
}
.ficha-corte img { width: 100%; height: 100%; object-fit: contain; }
/* La misma pieza dentro de la carta de guía: sin línea de corte, porque ahí no
   se recorta nada. */
.ficha-guia { display: grid; place-items: center; overflow: hidden; }
.ficha-guia img { width: 100%; height: 100%; object-fit: contain; }
/* Fichas de texto (los números de agente): la silueta la dibuja el SVG de
   HojaFichas, aquí solo se le da el tamaño y la tipografía. Ocupa algo menos
   que la caja para dejar canto al recortar. */
.ficha-texto {
  width: 92%; height: 92%;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.ficha-texto text {
  font-family: 'Barlow Condensed', sans-serif; font-weight: 700;
  font-size: 44px; letter-spacing: -0.02em;
}
.pie-fichas {
  font-family: 'Barlow', sans-serif; font-size: 2.6mm; line-height: 1.4;
  color: #666; text-align: center; margin: 4mm auto 0; max-width: 150mm;
}

/* ---------- Fichas cenitales ---------- */
/* Un disco por agente (print/HojasCenitales.jsx). El diámetro y el cuerpo de
   letra llegan en línea, en mm, desde la escala elegida. La línea de corte es
   el outline, que sigue el border-radius y queda por fuera del disco. La foto
   es la de la ficha de datos, con su encuadre (fotoCentro). */
.ficha-cenital {
  position: relative; box-sizing: border-box; border-radius: 50%; overflow: hidden;
  border: 0.45mm solid #1A1A1A; background: #D9D3C7;
  outline: 0.2mm dashed #999; outline-offset: 0.7mm;
  display: flex; align-items: center; justify-content: center;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
  break-inside: avoid;
}
.ficha-cenital img {
  position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover;
}
.ficha-cenital-iniciales {
  font-family: 'Barlow Condensed', sans-serif; font-weight: 700; font-size: 2.6em; color: #1A1A1A;
}
/* Banner curvo del nombre (BannerCurvo en HojasCenitales.jsx): la franja y el
   texto los dibuja el SVG; aquí solo se le da la tipografía. */
.ficha-cenital-arco { position: absolute; inset: 0; width: 100%; height: 100%; }
/* El mismo disco como icono de la hoja de control «tablero»: no se recorta, así
   que sin línea de corte, y con el canto grueso de un token de VTT. */
.ficha-cenital.ficha-cenital-icono { outline: none; border-width: 1mm; }
.ficha-cenital-arco text {
  font-family: 'Barlow Condensed', sans-serif; font-weight: 700; fill: #FFF;
  text-transform: uppercase; letter-spacing: 0.04em;
}

/* Discos, tokens y hoja de control van uno tras otro, sin salto forzado: un
   folio si cabe. Cualquiera puede faltar, así que el aire va entre hermanos. */
.hoja-cenitales > * + * { margin-top: 8mm; }

/* Hoja de control de escuadra: una fila por agente. La cabecera no se queda
   sola al pie de una página, y ninguna fila se parte. */
.control-escuadra { font-family: 'Barlow Condensed', sans-serif; color: #1A1A1A; }
.control-cabecera, .control-tabla thead { break-after: avoid; break-inside: avoid; }
.control-tabla tr { break-inside: avoid; }
.control-cabecera {
  display: flex; justify-content: space-between; align-items: flex-end;
  border-bottom: 0.6mm solid #1A1A1A; padding-bottom: 2mm; margin-bottom: 3mm;
}
.control-titulo { font-size: 7mm; font-weight: 700; text-transform: uppercase; line-height: 1; }
.control-mazo { font-size: 3.4mm; color: #555; text-transform: uppercase; letter-spacing: 0.05em; }
.control-partida { display: flex; gap: 4mm; padding-right: 2mm; font-size: 3.4mm; align-items: center; }
.control-casilla {
  display: inline-block; width: 3mm; height: 3mm; border: 0.3mm solid #1A1A1A;
  vertical-align: -0.4mm; margin: 0 0.6mm 0 1.4mm;
}
.control-tabla { width: 100%; border-collapse: collapse; font-size: 3.2mm; }
.control-tabla th {
  text-align: left; font-size: 2.8mm; text-transform: uppercase; letter-spacing: 0.05em;
  border-bottom: 0.3mm solid #1A1A1A; padding: 1mm 1.2mm;
}
.control-tabla td {
  border-bottom: 0.2mm solid #BBB; padding: 1.6mm 1.2mm; vertical-align: middle;
  text-align: center; height: 11mm;
}
.control-tabla td:first-child, .control-tabla th:first-child { text-align: left; }
.control-nombre { font-size: 4mm; font-weight: 700; text-transform: uppercase; line-height: 1.05; }
.control-tipo { font-size: 2.6mm; color: #666; line-height: 1.1; }
.control-heridas { display: flex; flex-wrap: wrap; gap: 0.6mm; max-width: 52mm; }
.control-herida {
  width: 4.2mm; height: 4.2mm; border: 0.3mm solid #1A1A1A; box-sizing: border-box;
  font-size: 2.2mm; line-height: 3.6mm; text-align: center; color: #888;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.control-herida.herido { background: #DDD; }
.control-estado { text-align: left !important; white-space: nowrap; font-size: 3mm; }
.control-estado > span { display: block; line-height: 1.5; }
.control-estado .control-casilla { margin-left: 0; }
.control-notas { width: 30%; }

/* Hoja de control «tablero» (ControlTablero): el anillo lo dibuja el SVG a su
   tamaño en mm, y el icono va encima, centrado. En rejilla, los datos van
   debajo del anillo; con la ficha adjunta, un agente por línea y la carta al
   lado. */
.tablero-rejilla { display: flex; flex-wrap: wrap; gap: 4mm; justify-content: center; }
.tablero-agente { display: flex; flex-direction: column; align-items: center; gap: 1.6mm; break-inside: avoid; }
.tablero-lineas { display: flex; flex-direction: column; gap: 4mm; }
/* Con ficha (LineaConFicha): el recuadro envuelve anillo, heridas y datos; el
   color del borde llega en línea, del arquetipo. La barra del título imita la
   de la ficha de datos de CartaFace, con el nombre y el operativo debajo. */
.tablero-linea {
  display: flex; align-items: flex-start; break-inside: avoid;
  border: 0.6mm solid; border-radius: 2.5mm; padding: 2mm;
  font-family: 'Barlow', sans-serif; color: #1B1F26;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.tablero-ficha { flex: 1; min-width: 0; }
.tablero-ficha-cabecera { display: flex; align-items: stretch; gap: 0.8mm; padding: 0 0 1.4mm; }
.tablero-ficha-titulo {
  flex: 1; min-width: 0; background: #14181F; color: #F5F0E4; border-radius: 0.8mm 0 0 0.8mm;
  padding: 0.9mm 2mm 0.7mm; display: flex; flex-direction: column; justify-content: center;
  font-family: 'Barlow Condensed', sans-serif; font-weight: 700; text-transform: uppercase;
}
.tablero-ficha-nombre { font-size: 3.8mm; letter-spacing: 0.05em; line-height: 1.05; }
.tablero-ficha-operativo { font-size: 2.4mm; letter-spacing: 0.06em; line-height: 1.1; color: #E0876B; }
.tablero-ficha .tablero-ficha-cuerpo { column-count: 2; column-gap: 3mm; padding: 0 2.5mm; }
.tablero-anillo {
  position: relative; flex: none;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.tablero-anillo svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.tablero-anillo .ficha-cenital { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); }
.tablero-datos { width: 100%; display: flex; flex-direction: column; gap: 1.2mm; text-align: center; }
.tablero-datos .control-heridas, .tablero-agente > .control-heridas { justify-content: center; max-width: none; }
.tablero-stats { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.4mm 2mm; font-size: 2.8mm; text-transform: uppercase; }
.tablero-stats b { font-size: 3.4mm; }

/* Diálogo de fichas cenitales */
.cenital-fila {
  border: 1px solid transparent; border-radius: 6px; padding: 4px 6px; margin-bottom: 2px; opacity: 0.75;
}
.cenital-fila.activa { opacity: 1; background: var(--control); border-color: var(--linea); }
/* Imprimir, plegado al pie del diálogo de banda: es secundario a guardarla. */
.cenital-imprimir { margin-top: 14px; border-top: 1px solid var(--linea); padding-top: 8px; }
.cenital-imprimir summary {
  cursor: pointer; list-style: none; padding: 6px 0;
  font-family: 'Barlow Condensed', sans-serif; font-size: 13px; font-weight: 600;
  letter-spacing: 0.08em; text-transform: uppercase; color: var(--acento);
  display: flex; align-items: center; gap: 6px;
}
.cenital-imprimir summary::-webkit-details-marker { display: none; }
.cenital-imprimir summary::before {
  content: "▸"; font-size: 10px; color: var(--tenue);
  transition: transform .15s ease; display: inline-block;
}
.cenital-imprimir[open] > summary::before { transform: rotate(90deg); }
/* Las bandas guardadas de la baraja, en la fila de acciones. */
/* Fila de acciones del visor: herramientas de la baraja a un lado y, separado y
   rotulado, el grupo de «Mis equipos» (crear banda y las bandas guardadas). */
.grupo-acciones { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; }
.grupo-equipos {
  padding: 3px 4px 3px 10px; border: 1px solid var(--linea); border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
}
.grupo-etiqueta {
  font-family: 'Barlow Condensed', sans-serif; font-size: 11px; font-weight: 600;
  letter-spacing: 0.1em; text-transform: uppercase; color: var(--tenue); white-space: nowrap;
}
.btn-crear-banda { border-style: dashed; }
.btn-banda { max-width: 18ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.btn-banda:hover { border-color: var(--acento); color: var(--acento); }
.cenital-cabeza { display: flex; align-items: center; gap: 8px; }
.cenital-cabeza .nombre { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
.cenital-retrato {
  width: 32px; height: 32px; border-radius: 50%; overflow: hidden; flex: none; background: #2a3448;
}
.cenital-retrato img { width: 100%; height: 100%; object-fit: cover; }
.cenital-contador { display: flex; align-items: center; gap: 6px; font-size: 13px; }
.cenital-contador b { min-width: 1.4em; text-align: center; }
.cenital-exceso { color: #E9A23B; font-size: 12px; }
.cenital-nombres {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 4px;
  margin: 6px 0 2px 40px;
}
.cenital-nombres input { width: 100%; box-sizing: border-box; font-size: 13px; }

/* ---------- Pruebas de control en mesa (print/TarjetasControl.jsx) ---------- */
/* Todo en mm reales: son piezas de jugador, no escalan con 15/28 mm. Las piezas
   no se parten entre páginas. Sin comillas invertidas en estos comentarios: el
   CSS vive dentro de una plantilla de texto. */
.ctl-seccion { margin-top: 6mm; font-family: 'Barlow Condensed', sans-serif; color: #1A1A1A; }
.ctl-seccion h3 {
  font-size: 4.2mm; margin: 0 0 1mm; text-transform: uppercase; letter-spacing: 0.04em;
  border-bottom: 0.5mm solid #E8642C; padding-bottom: 0.6mm; break-after: avoid;
}
.ctl-seccion .pie-fichas { text-align: left; margin: 0 0 2.5mm; max-width: none; }
.ctl-rejilla { display: flex; flex-wrap: wrap; gap: 3mm; align-items: flex-start; margin-bottom: 4mm; }
.ctl-grupo { display: flex; flex-wrap: wrap; gap: 3mm; break-inside: avoid; }
.ctl-pieza { break-inside: avoid; flex: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.ctl-capa-rotulo { font-family: 'Barlow Condensed', sans-serif; font-size: 2.4px; font-weight: 700; text-anchor: middle; }

.ctl-carta-a, .ctl-carta-b {
  position: relative; box-sizing: border-box; background: #FFF; overflow: hidden;
  border: 0.3mm solid #1A1A1A; border-radius: 2mm; outline: 0.2mm dashed #999; outline-offset: 0.8mm;
}
.ctl-zona-texto { position: absolute; overflow: hidden; display: flex; flex-direction: column; gap: 1mm; }
.ctl-cabecera { display: flex; gap: 1.6mm; align-items: center; border-bottom: 0.4mm solid #E8642C; padding-bottom: 1mm; }
.ctl-retrato { flex: none; border-radius: 50%; overflow: hidden; border: 0.35mm solid #1A1A1A; background: #D9D3C7; }
.ctl-retrato img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ctl-titulos { min-width: 0; flex: 1; }
.ctl-nombre { font-size: 3.6mm; font-weight: 700; text-transform: uppercase; line-height: 1; }
.ctl-tipo { font-size: 1.9mm; color: #666; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ctl-stats { display: flex; gap: 2mm; font-size: 2.1mm; margin-top: 0.5mm; }
.ctl-stats b { font-size: 2.6mm; }
.ctl-reglas { font-family: 'Barlow', sans-serif; font-size: 1.9mm; line-height: 1.2; }
.ctl-armas { width: 100%; border-collapse: collapse; font-size: 1.8mm; margin-bottom: 0.8mm; }
.ctl-armas th { text-align: left; font-family: 'Barlow Condensed', sans-serif; text-transform: uppercase;
  border-bottom: 0.25mm solid #1A1A1A; padding: 0 0.6mm; }
.ctl-armas td { border-bottom: 0.15mm solid #DDD; padding: 0.2mm 0.6mm; vertical-align: top; }
.ctl-armas td:first-child { font-weight: 700; }
.ctl-accion { border-left: 0.6mm solid #E8642C; padding-left: 1mm; margin-top: 0.8mm; }
.ctl-accion b { font-family: 'Barlow Condensed', sans-serif; font-size: 2.1mm; text-transform: uppercase; }

.ctl-herida {
  position: absolute; box-sizing: border-box; border: 0.3mm solid #1A1A1A; border-radius: 0.6mm;
  font-size: 2.2mm; display: flex; align-items: center; justify-content: center; color: #888;
}
.ctl-herida.herido { background: #DDD; }
.ctl-pozo {
  position: absolute; box-sizing: border-box; border-radius: 50%; border: 0.3mm dashed #888; background: #F2EFE9;
  font-size: 1.8mm; font-weight: 700; color: #999; display: flex; align-items: center; justify-content: center;
}
.ctl-ficha-pozo {
  border-radius: 50%; box-sizing: border-box; border: 0.4mm solid #1A1A1A; background: #FFF;
  outline: 0.2mm dashed #999; outline-offset: 0.6mm;
  font-size: 1.7mm; font-weight: 700; display: flex; align-items: center; justify-content: center; text-align: center;
}
.ctl-ficha-pozo.oscura { background: #24282d; color: #F5F1E8; }
.ctl-marcador-vida {
  width: 4.6mm; height: 4.6mm; border-radius: 50%; background: #E8642C; border: 0.3mm solid #1A1A1A;
  outline: 0.2mm dashed #999; outline-offset: 0.5mm;
}

.ctl-pista { position: absolute; top: 3mm; right: 0; display: flex; flex-direction: column; }
.ctl-pista-casilla {
  display: flex; align-items: center; justify-content: center; font-size: 2mm; font-weight: 700;
  border-top: 0.2mm solid #BBB; border-left: 0.3mm solid #1A1A1A; background: #F2EFE9;
}
.ctl-pista-casilla.herido { background: #D6D0C4; }
.ctl-tira {
  display: flex; flex-direction: column; box-sizing: border-box; border: 0.3mm solid #1A1A1A;
  outline: 0.2mm dashed #999; outline-offset: 0.6mm;
}
.ctl-tira-cara {
  flex: 1; display: flex; align-items: center; justify-content: center; overflow: hidden;
  writing-mode: vertical-rl; font-size: 2.4mm; font-weight: 700; letter-spacing: 0.06em; background: #FFF;
}
.ctl-tira-cara + .ctl-tira-cara { border-top: 0.25mm dotted #1A1A1A; }
.ctl-tira-cara.dorso { transform: rotate(180deg); background: #24282d; color: #F5F1E8; }
.ctl-tira-cara.imagen { writing-mode: horizontal-tb; background: #FFF; color: #1A1A1A; }
.ctl-tira-cara img { width: 92%; height: 92%; object-fit: contain; }

/* ---------- Hoja de miniaturas de papel ---------- */
/* Misma plancha que las fichas (etiqueta, rejilla, pie), pieza aparte porque el
   recorte es una figura de pie y no un token: caja más alta que ancha.
   FLEX y no grid (a propósito, a diferencia de .ficha-corte): con
   display:grid + place-items:center, Chrome recorta una imagen alta y
   estrecha con object-fit:contain aunque la caja mida lo que tiene que medir
   —bug de Chromium, no del CSS—; con flexbox la misma imagen se ve entera.
   Una miniatura de pie es justo la proporción que lo dispara. */
.miniatura-corte {
  outline: 0.2mm dashed #999;
  display: flex; align-items: center; justify-content: center; overflow: hidden;
}
.miniatura-corte img { width: 100%; height: 100%; object-fit: contain; }

/* ---------- Movimiento y carácter ---------- */
/* Una sola capa encima de lo anterior: no cambia la maquetación de nada, solo
   cómo entra y cómo responde. El tono es el de una pizarra táctica —retícula,
   esquinas de mira, un barrido de escáner—, con la misma paleta y tipografía.
   Todo cae con prefers-reduced-motion (al final de la sección). */

/* Respuesta táctil de los controles: transición en lo que cambia al pasar y
   un hundimiento leve al pulsar. */
.btn, .chip, .selector-boton, .usuario-boton, .mazo-fila, .mini-marca, .sel-carta,
.fila-sel, .mp-marcadores button, .mp-lateral button, .detalle-nav, .enlace {
  transition: border-color var(--t-rapido) ease, background-color var(--t-rapido) ease,
    color var(--t-rapido) ease, box-shadow var(--t-medio) var(--curva),
    opacity var(--t-medio) ease, filter var(--t-medio) ease, transform var(--t-rapido) var(--curva);
}
.btn:active:not(:disabled), .chip:active, .selector-boton:active, .usuario-boton:active,
.mazo-fila:active, .mp-marcadores button:active:not(:disabled) { transform: scale(0.97); }
.btn:hover:not(:disabled), .chip:hover, .selector-boton:hover, .usuario-boton:hover {
  box-shadow: 0 0 0 3px var(--acento-velo);
}

/* Foco de teclado: hasta ahora solo los inputs lo enseñaban; con Tab no se
   sabía qué botón estaba en foco. Solo con :focus-visible, así el ratón no
   deja anillos al hacer clic. */
:where(button, a, summary, [tabindex]):focus-visible {
  outline: 2px solid var(--acento); outline-offset: 2px; border-radius: 6px;
}

/* Botón primario: un destello que barre el botón al pasar, como un reflejo en
   la placa. El pseudo va recortado por el propio botón. */
.btn-primario { position: relative; overflow: hidden; isolation: isolate; }
.btn-primario::after {
  content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background: linear-gradient(105deg, transparent 35%, rgba(255, 255, 255, 0.16) 50%, transparent 65%);
  transform: translateX(-120%);
}
.btn-primario:hover:not(:disabled)::after { transform: translateX(120%); transition: transform .6s var(--curva); }

/* La marca: una barra del acento delante, que «enciende» con un parpadeo al
   cargar, como una pantalla que arranca. */
.portada-marca { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
.portada-marca::before {
  content: ""; width: 4px; height: 0.95em; border-radius: 1px; background: var(--acento);
  box-shadow: 0 0 10px var(--acento-brillo);
  animation: enciende .9s steps(1, end) backwards;
}
@keyframes enciende {
  0% { opacity: 0; } 18% { opacity: 1; } 28% { opacity: 0.2; } 40% { opacity: 1; }
  52% { opacity: 0.5; } 60%, 100% { opacity: 1; }
}

/* Chip de sección activo: el subrayado crece desde el centro al elegirlo. */
.chip { position: relative; }
.chip.activa { box-shadow: inset 0 0 0 1px var(--acento-velo); }
.barra nav.chips .chip.activa::after {
  content: ""; position: absolute; left: 22%; right: 22%; bottom: 1px; height: 2px;
  background: var(--acento); border-radius: 2px; animation: crece var(--t-medio) var(--curva) backwards;
}
@keyframes crece { from { transform: scaleX(0); } }

/* Portada: las tarjetas entran escalonadas (--i lo pone Portada.jsx) y al
   pasar se encuadran con cuatro esquinas de mira. */
/* El título de cada grupo entra con su raya del acento trazándose debajo; las
   tarjetas, escalonadas de arriba abajo por toda la portada (--i es la
   posición global, no la del grupo), y el icono llega un instante después con
   un rebote, como una ficha que se coloca. Se repite al cambiar de filtro
   porque Portada monta la lista de nuevo. */
.portada-grupo-titulo h2 {
  position: relative; display: inline-block; padding-bottom: 5px;
  animation: aparece var(--t-lento) var(--curva) backwards;
  animation-delay: calc(var(--g, 0) * 90ms);
}
.portada-grupo-titulo h2::after {
  content: ""; position: absolute; left: 0; bottom: 0; height: 2px; width: 100%;
  background: linear-gradient(90deg, var(--acento), transparent);
  transform-origin: left; animation: traza .7s var(--curva) backwards;
  animation-delay: calc(var(--g, 0) * 90ms + 120ms);
}
.portada-grupo-titulo p { animation: funde var(--t-lento) ease backwards; animation-delay: calc(var(--g, 0) * 90ms + 160ms); }
@keyframes traza { from { transform: scaleX(0); } }
.portada-baraja {
  position: relative;
  --retardo: calc(min(var(--i, 0), 24) * 30ms + 80ms);
  animation: tarjeta-entra .5s var(--curva) backwards;
  animation-delay: var(--retardo);
  transition: border-color var(--t-rapido) ease, transform var(--t-medio) var(--curva),
    box-shadow var(--t-medio) var(--curva), background-color var(--t-medio) ease;
}
.portada-baraja::before {
  content: ""; position: absolute; inset: -5px; pointer-events: none; border-radius: 12px;
  opacity: 0; transform: scale(1.04);
  transition: opacity var(--t-medio) ease, transform var(--t-medio) var(--curva);
  /* Las esquinas son cuatro tramos de borde pintados con gradientes. */
  --tramo: 12px;
  background:
    linear-gradient(var(--acento), var(--acento)) top left / var(--tramo) 2px,
    linear-gradient(var(--acento), var(--acento)) top left / 2px var(--tramo),
    linear-gradient(var(--acento), var(--acento)) top right / var(--tramo) 2px,
    linear-gradient(var(--acento), var(--acento)) top right / 2px var(--tramo),
    linear-gradient(var(--acento), var(--acento)) bottom left / var(--tramo) 2px,
    linear-gradient(var(--acento), var(--acento)) bottom left / 2px var(--tramo),
    linear-gradient(var(--acento), var(--acento)) bottom right / var(--tramo) 2px,
    linear-gradient(var(--acento), var(--acento)) bottom right / 2px var(--tramo);
  background-repeat: no-repeat;
}
.portada-baraja:hover, .portada-baraja:focus-visible {
  background-color: var(--control-alto);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35), 0 0 0 1px var(--acento-velo);
}
.portada-baraja:hover::before, .portada-baraja:focus-visible::before { opacity: 1; transform: scale(1); }
.portada-baraja:active { transform: translateY(0) scale(0.985); }
.portada-baraja-icono img { transition: transform var(--t-medio) var(--curva-muelle), filter var(--t-medio) ease; }
.portada-baraja:hover .portada-baraja-icono img {
  transform: scale(1.08) rotate(-3deg); filter: drop-shadow(0 0 6px var(--acento-brillo));
}
@keyframes aparece { from { opacity: 0; transform: translateY(10px); } }
@keyframes tarjeta-entra {
  from { opacity: 0; transform: translateY(16px) scale(0.97); border-color: var(--acento); }
  60% { border-color: var(--acento); }
}
/* El icono, por separado: su propio retardo detrás de la tarjeta. Va en el
   contenedor y no en la imagen, que ya lleva la transición del hover. */
.portada-baraja-icono { animation: icono-entra .55s var(--curva-muelle) backwards; animation-delay: calc(var(--retardo) + 120ms); }
@keyframes icono-entra { from { opacity: 0; transform: scale(0.55) rotate(-12deg); } }

/* La baraja de la que se vuelve: un pulso del acento y las esquinas de mira
   un momento, para no perder el sitio en una portada larga. */
.portada-baraja[data-ultima] { animation: tarjeta-entra .5s var(--curva) backwards, destaca 1.6s ease-out .45s; }
.portada-baraja[data-ultima]::before { animation: mira 1.6s var(--curva) .45s; }
@keyframes destaca {
  0% { box-shadow: 0 0 0 0 var(--acento-brillo); border-color: var(--acento); }
  70% { box-shadow: 0 0 0 10px transparent; border-color: var(--acento); }
}
@keyframes mira { 0%, 60% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1.04); } }

/* ---- Abrir una baraja (View Transition, ver conTransicion en App.jsx) ----
   Los nombres de transición solo existen con .vt-baraja en <html>: el icono y
   el nombre de la tarjeta pulsada vuelan hasta el selector de la barra (y de
   vuelta al cerrar), mientras la portada se aleja y el visor llega. */
html.vt-baraja .portada-baraja[data-ultima] .portada-baraja-icono img,
html.vt-baraja .selector-boton img { view-transition-name: baraja-icono; }
html.vt-baraja .portada-baraja[data-ultima] .portada-baraja-texto strong,
html.vt-baraja .selector-nombre { view-transition-name: baraja-nombre; }
/* La tarjeta de destino no hace su entrada: icono y nombre le llegan volando,
   y si siguiera a media opacidad al aterrizar se verían parpadear. */
.portada-baraja[data-ultima] { --retardo: 0ms; }
.portada-baraja[data-ultima] .portada-baraja-icono { animation: none; }

::view-transition-group(baraja-icono), ::view-transition-group(baraja-nombre) {
  animation-duration: .5s; animation-timing-function: var(--curva);
}
::view-transition-old(baraja-nombre), ::view-transition-new(baraja-nombre) {
  /* Texto de distinto tamaño: se encaja por alto para que no se estire. */
  height: 100%; object-fit: contain; object-position: left center;
}
/* El icono deja una estela del acento mientras vuela. */
::view-transition-new(baraja-icono) { animation: vt-icono .5s var(--curva) both; }
@keyframes vt-icono { 40% { filter: drop-shadow(0 0 10px var(--acento)); } }

html.vt-entrar::view-transition-old(root) { animation: vt-alejar .3s var(--curva) both; }
html.vt-entrar::view-transition-new(root) { animation: vt-acercar .45s var(--curva) .08s both; }
html.vt-salir::view-transition-old(root) { animation: vt-retirar .28s var(--curva) both; }
html.vt-salir::view-transition-new(root) { animation: vt-volver .42s var(--curva) .05s both; }
html.vt-cambiar::view-transition-old(root) { animation: vt-sale-izq .26s var(--curva) both; }
html.vt-cambiar::view-transition-new(root) { animation: vt-entra-der .4s var(--curva) .04s both; }
/* Entrar es acercarse a la baraja; volver, alejarse de ella. */
@keyframes vt-alejar { to { opacity: 0; transform: scale(0.96); filter: blur(3px); } }
@keyframes vt-acercar { from { opacity: 0; transform: scale(1.03); } }
@keyframes vt-retirar { to { opacity: 0; transform: scale(1.03); filter: blur(3px); } }
@keyframes vt-volver { from { opacity: 0; transform: scale(0.97); } }
@keyframes vt-sale-izq { to { opacity: 0; transform: translateX(-28px); } }
@keyframes vt-entra-der { from { opacity: 0; transform: translateX(28px); } }

/* Al llegar al visor, la fila de la baraja se monta en orden: los filtros
   entran uno detrás de otro, por delante del reparto de cartas. */
.barra-baraja { animation: aparece var(--t-medio) var(--curva) backwards; }
.chips-filtro .chip { animation: aparece var(--t-medio) var(--curva) backwards; }
.chips-filtro .chip:nth-child(2) { animation-delay: 40ms; }
.chips-filtro .chip:nth-child(3) { animation-delay: 80ms; }
.chips-filtro .chip:nth-child(4) { animation-delay: 120ms; }
.chips-filtro .chip:nth-child(5) { animation-delay: 160ms; }
.chips-filtro .chip:nth-child(6) { animation-delay: 200ms; }
.chips-filtro .chip:nth-child(n+7) { animation-delay: 240ms; }

/* La tira: al abrir una baraja las cartas se reparten de izquierda a derecha.
   Se anima el lienzo de dentro, no .mini, porque el transform de .mini es del
   dock y la opacidad de .mini-abrir marca la selección. */
.mini-lienzo {
  animation: reparte .5s var(--curva) backwards;
  animation-delay: calc(min(var(--i, 0), 14) * 40ms);
}
@keyframes reparte { from { opacity: 0; transform: translateY(22px) rotate(-2deg); } }
.mini-abrir { transition: opacity var(--t-medio) ease, filter var(--t-medio) ease, border-color var(--t-rapido) ease, box-shadow var(--t-medio) var(--curva); }
.mini.marcada .mini-abrir { box-shadow: 0 0 0 1px var(--acento-velo), 0 8px 22px rgba(0, 0, 0, 0.35); }
/* Marcar una carta para imprimir: la casilla da un pequeño salto. */
.mini.marcada .mini-marca { animation: marca .32s var(--curva-muelle); background: var(--acento-hondo); color: var(--titulo); }
@keyframes marca { 0% { transform: scale(0.6); } 100% { transform: scale(1); } }

/* Detalle: las flechas empujan hacia su lado. */
.detalle-nav { transition: color var(--t-rapido) ease, transform var(--t-medio) var(--curva); }
.detalle-nav.izq:hover { transform: translateX(-4px); }
.detalle-nav.der:hover { transform: translateX(4px); }

/* Lo que se abre encima entra en vez de aparecer de golpe. */
.modal-fondo { animation: funde var(--t-medio) ease backwards; }
.modal { animation: emerge var(--t-medio) var(--curva) backwards; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55); }
.selector-popup, .usuario-popup, .sugerencias {
  animation: despliega var(--t-medio) var(--curva) backwards; transform-origin: top left;
}
.usuario-popup { transform-origin: top right; }
.indice { animation: desde-izq var(--t-medio) var(--curva) backwards; }
.mp-cajon-fondo { animation: funde var(--t-medio) ease backwards; }
.mp-cajon.izq { animation: desde-izq var(--t-medio) var(--curva) backwards; }
.mp-cajon.der { animation: desde-der var(--t-medio) var(--curva) backwards; }
.ampliacion { animation: funde var(--t-medio) ease backwards; }
.ampliacion-caja { animation: emerge var(--t-lento) var(--curva) backwards; }
@keyframes funde { from { opacity: 0; } }
@keyframes emerge { from { opacity: 0; transform: translateY(14px) scale(0.98); } }
@keyframes despliega { from { opacity: 0; transform: translateY(-6px) scale(0.97); } }
@keyframes desde-izq { from { transform: translateX(-24px); opacity: 0; } }
@keyframes desde-der { from { transform: translateX(24px); opacity: 0; } }

/* Desplegables (índice, selector, imprimir plegado): el contenido cae suave. */
details[open] > summary ~ * { animation: aparece var(--t-medio) var(--curva) backwards; }

/* La mano de la partida: el naipe elegido sube con un pelín de muelle. */
.mp-naipe { transition: top var(--t-medio) var(--curva-muelle), box-shadow var(--t-medio) ease, filter var(--t-medio) ease, border-color var(--t-rapido) ease; }
.mp-marcadores button.marcado { animation: marca .28s var(--curva-muelle); }
.mp-guardado.guardando { animation: late 1s ease-in-out infinite; }
@keyframes late { 50% { opacity: 0.45; } }

/* Pantallas de acceso y de carga (App.jsx). */
.pantalla-acceso { min-height: 100dvh; display: grid; place-items: center; padding: 16px; box-sizing: border-box; }
.pantalla-acceso .panel { padding: 24px; animation: emerge var(--t-lento) var(--curva) backwards; position: relative; }
.pantalla-estado { text-align: center; max-width: 520px; }
.pantalla-acciones { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.pantalla-login { width: min(360px, calc(100vw - 32px)); }
.pantalla-login h1 { margin-top: 0; }
.pantalla-login label:not(.check-linea) { display: block; margin-bottom: 12px; }
.pantalla-login .check-linea { margin-bottom: 16px; }
.pantalla-login .botones { display: flex; flex-wrap: wrap; gap: 8px; }
.pantalla-login .pie { font-size: 12px; margin-bottom: 0; }
/* Barrido de escáner sobre el borde superior del panel mientras se espera. */
.panel.cargando { overflow: hidden; }
.panel.cargando::before {
  content: ""; position: absolute; left: 0; right: 0; top: 0; height: 2px;
  background: linear-gradient(90deg, transparent, var(--acento), transparent);
  background-size: 40% 100%; background-repeat: no-repeat;
  animation: escanea 1.3s ease-in-out infinite;
}
.cargador {
  display: block; width: 34px; height: 34px; margin: 2px auto 14px; border-radius: 50%;
  border: 2px solid var(--linea); border-top-color: var(--acento);
  animation: gira .9s linear infinite;
}
@keyframes escanea { from { background-position: -40% 0; } to { background-position: 140% 0; } }
@keyframes gira { to { transform: rotate(360deg); } }

/* Quien pide menos movimiento lo tiene: fuera entradas, bucles y escalas. Se
   conservan los cambios de color, que no mueven nada. */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.001ms !important; animation-iteration-count: 1 !important;
    animation-delay: 0s !important; scroll-behavior: auto !important;
  }
  .btn, .chip, .portada-baraja, .detalle-nav, .mp-naipe, .portada-baraja-icono img { transition-property: color, background-color, border-color, opacity !important; }
  .portada-baraja:hover, .portada-baraja-icono img { transform: none !important; }
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
}

/* ---------- Impresión ---------- */
@page { size: A4; margin: 6mm; }
/* ---------- Partidas ---------- */
/* Montaje: un formulario sobre la portada, con los grupos de casillas. */
.mp-montar { display: grid; gap: 14px; }
.mp-montar .portada-grupo-titulo { margin: 0; }
.portada-grupo-titulo:has(> button) { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.mp-campo { display: grid; gap: 4px; max-width: 520px; font-size: 13px; }
.mp-campo > span { color: var(--tenue); font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; }
.mp-campo input, .mp-campo select, .mp-cajon-buscar {
  background: var(--fondo); color: var(--texto); border: 1px solid var(--linea);
  border-radius: 6px; padding: 8px 10px; font: inherit;
}
.mp-grupo { border: 1px solid var(--linea); border-radius: 10px; padding: 10px 14px 12px; margin: 0; }
.mp-grupo legend {
  display: flex; align-items: center; gap: 8px; padding: 0 6px;
  color: var(--titulo); font-family: 'Barlow Condensed', sans-serif; font-size: 15px;
  letter-spacing: 0.06em; text-transform: uppercase;
}
.mp-grupo legend em { font-style: normal; font-size: 12px; text-transform: none; letter-spacing: 0; }
.mp-opciones { display: grid; gap: 4px 14px; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
.mp-opcion { display: flex; gap: 8px; align-items: baseline; font-size: 13px; padding: 3px 0; cursor: pointer; }
.mp-nota { font-size: 12px; margin-top: 22px; }

/* En la mesa: toda la ventana. Arriba la barra, en medio la carta con sus
   marcadores y las pestañas de las barajas auxiliares a los lados, abajo la
   mano de naipes. */
.mp {
  position: fixed; inset: 0; z-index: 55;
  display: flex; flex-direction: column; height: 100dvh;
  background: var(--fondo); color: var(--texto);
}
.mp-barra {
  position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px;
  padding: max(8px, env(safe-area-inset-top)) 12px 8px; border-bottom: 1px solid var(--linea);
  background: var(--panel);
}
.mp-titulo {
  flex: 1 1 200px; min-width: 0; margin: 0; color: var(--titulo);
  font-family: 'Barlow Condensed', sans-serif; font-size: 18px; letter-spacing: 0.06em; text-transform: uppercase;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.mp-titulo .tenue { font-size: 14px; text-transform: none; letter-spacing: 0; }
.mp-ronda { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--tenue); }
.mp-ronda strong { color: var(--texto); }
.mp-contador { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; }
.mp-contador strong { color: var(--acento); }
.mp-acciones { display: flex; gap: 6px; align-items: center; }
.mp-guardado { font-size: 11px; color: var(--tenue); white-space: nowrap; }
.mp-guardado.error { color: var(--error); }
.mp-guardado.guardando { color: var(--acento); }
.mp-rival-resumen {
  background: none; border: 1px solid var(--linea); border-radius: 999px; padding: 4px 10px;
  color: var(--texto); font: inherit; font-size: 12px; cursor: pointer; white-space: nowrap;
}
.mp-rival-resumen:hover, .mp-rival-resumen.nuevo { border-color: #C7431F; }
.mp-lateral button.mp-pestana-rival { background: #3A1E1A; border-color: #C7431F; color: #F3C9BC; }
.mp-lateral button.mp-pestana-rival.nuevo { box-shadow: 0 0 0 2px #C7431F; }
.mp-cajon-rival { border-left-color: #C7431F !important; }
.mp-rival-cifras { margin: 0; font-size: 12px; }
.mp-rival-op { display: grid; gap: 3px; }
.mp-cajon-lista button.activado { opacity: 0.6; }
.mp-cajon-lista button.incapacitado strong { text-decoration: line-through; color: var(--error); }
.mp-rival-subtitulo {
  margin: 10px 0 0; color: var(--tenue); font-family: 'Barlow Condensed', sans-serif;
  font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase;
}
.mp-rival-detalle { margin: 10px 0 0; padding-left: 18px; font-size: 13px; line-height: 1.6; }
.mp-cajon-carta { display: grid; gap: 8px; align-content: start; }
.mp-aviso-ronda { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 8px 12px 0; }
.mp-progreso { position: absolute; left: 0; right: 0; bottom: -1px; height: 3px; background: var(--linea); }
.mp-progreso span { display: block; height: 100%; background: var(--acento); transition: width 0.2s ease; }
.mp-aviso { margin: 8px 12px 0; }

.mp-cuerpo { flex: 1; min-height: 0; display: flex; }
.mp-centro { flex: 1; min-width: 0; min-height: 0; display: flex; }
.mp-escena { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; padding: 12px; gap: 8px; }
.mp-caras { justify-content: center; }
.mp-carta { flex: 1; min-height: 0; }
.mp-carta.activada { opacity: 0.6; filter: grayscale(0.4); }
.mp-lienzo { width: 100%; height: 100%; display: grid; place-items: center; overflow: hidden; }
.mp-lienzo.al-ancho { height: auto; place-items: start center; }

/* Marcadores del operativo que se está viendo: columna a la derecha. */
.mp-marcadores {
  flex: none; width: 230px; display: flex; flex-direction: column; gap: 8px;
  padding: 12px; border-left: 1px solid var(--linea); overflow-y: auto; background: var(--panel);
}
.mp-marcadores-nombre {
  margin: 0 0 4px; display: grid; color: var(--titulo); font-family: 'Barlow Condensed', sans-serif;
  font-size: 18px; letter-spacing: 0.05em; text-transform: uppercase;
}
.mp-marcadores-nombre .tenue { font-size: 12px; }
.mp-marcadores button {
  min-height: 40px; background: var(--fondo); color: var(--texto); border: 1px solid var(--linea);
  border-radius: 6px; font: inherit; font-size: 13px; cursor: pointer;
}
.mp-marcadores button:hover:not(:disabled) { border-color: var(--acento); }
.mp-marcadores button:disabled { opacity: 0.4; cursor: default; }
.mp-marcadores button.marcado { color: #fff; font-weight: 600; }
.mp-segmentado { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 4px; }
.mp-paso { display: grid; grid-template-columns: 44px 1fr 44px; align-items: center; gap: 4px; text-align: center; font-size: 13px; }
.mp-paso button { font-size: 18px; }
.mp-paso strong { color: var(--acento); font-size: 17px; }
.mp-derivado {
  border: 2px solid; border-radius: 6px; padding: 6px; text-align: center;
  font-weight: 700; font-size: 13px; letter-spacing: 0.06em; text-transform: uppercase;
}
.mp-fichas { display: grid; grid-template-columns: repeat(auto-fill, minmax(62px, 1fr)); gap: 6px; margin-top: 4px; }
.mp-marcadores .mp-ficha { display: grid; justify-items: center; gap: 2px; padding: 4px; opacity: 0.55; }
.mp-marcadores .mp-ficha.marcado { opacity: 1; border-color: var(--acento); background: rgba(47, 184, 166, 0.15); }
.mp-ficha img { width: 34px; height: 34px; object-fit: contain; }
.mp-ficha > span { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 50%; background: #EFE9DA; color: #14181f; font-weight: 700; }
.mp-ficha small { font-size: 9px; line-height: 1.1; text-align: center; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }

/* Pestañas de las barajas auxiliares, en vertical pegadas a cada borde. */
.mp-lateral { flex: none; display: flex; flex-direction: column; justify-content: center; gap: 6px; padding: 8px 0; }
.mp-lateral button {
  writing-mode: vertical-rl; padding: 12px 6px; max-height: 40%;
  background: var(--panel); color: var(--texto); border: 1px solid var(--linea); cursor: pointer;
  font-family: 'Barlow Condensed', sans-serif; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase;
}
.mp-lateral button span { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mp-lateral.izq button { border-left: 0; border-radius: 0 8px 8px 0; transform: rotate(180deg); }
.mp-lateral.der button { border-right: 0; border-radius: 8px 0 0 8px; }
.mp-lateral button:hover, .mp-lateral button.activa { color: var(--acento); border-color: var(--acento); }

.mp-cajon-fondo { position: absolute; inset: 0; z-index: 5; background: rgba(6, 10, 18, 0.5); }
.mp-cajon {
  position: absolute; top: 0; bottom: 0; width: min(440px, 92vw);
  display: flex; flex-direction: column; gap: 8px; padding: 10px 12px;
  background: var(--panel); box-shadow: 0 0 30px rgba(0, 0, 0, 0.6);
}
.mp-cajon.izq { left: 0; border-right: 3px solid var(--acento); }
.mp-cajon.der { right: 0; border-left: 3px solid var(--acento); }
.mp-cajon-cabecera { display: flex; align-items: center; gap: 8px; }
.mp-cajon-cabecera h2 {
  flex: 1; min-width: 0; margin: 0; color: var(--titulo); font-family: 'Barlow Condensed', sans-serif;
  font-size: 17px; letter-spacing: 0.05em; text-transform: uppercase; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.mp-cajon-lista { list-style: none; margin: 0; padding: 0; overflow-y: auto; flex: 1; }
.mp-cajon-lista button {
  width: 100%; display: flex; justify-content: space-between; gap: 10px; padding: 8px 6px; text-align: left;
  background: none; color: var(--texto); border: 0; border-bottom: 1px solid var(--linea); font: inherit; font-size: 13px; cursor: pointer;
}
.mp-cajon-lista button:hover { color: var(--acento); }
.mp-cajon-lista .tenue { font-size: 11px; white-space: nowrap; }
.mp-cajon-carta { flex: 1; overflow-y: auto; }

/* La mano: solo asoma la cabecera de cada naipe (--asoma), en abanico
   desde un punto por debajo de la pantalla. El elegido sube. */
.mp-mano { position: relative; flex: none; height: 92px; overflow: hidden; border-top: 1px solid var(--linea); }
.mp-naipe {
  --asoma: 48px;
  position: absolute; top: calc(100% - var(--asoma));
  box-sizing: border-box; width: 116px; height: 124px; padding: 4px;
  display: flex; flex-direction: column; gap: 3px; text-align: left; cursor: pointer;
  background: #EFE9DA; border: 2px solid #5A6B7A; border-radius: 6px;
  box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.5);
  transform-origin: 50% 180%; transition: top 0.15s ease;
}
.mp-naipe-nombre {
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  padding: 0 5px; border-block: 3px solid transparent; background: #14181f; color: #f5f0e4;
  font-family: 'Barlow Condensed', sans-serif; font-size: 12px; font-weight: 600; line-height: 1.15;
  letter-spacing: 0.03em; text-transform: uppercase;
}
.mp-naipe.apoyo { background: #DCE7E5; border-color: #1F7A6D; }
.mp-naipe.apoyo .mp-naipe-nombre { background: #1F4F49; }
.mp-naipe-tipo { color: #1F4F49; font-size: 10px; padding: 0 4px; }
.mp-naipe-marcas { display: flex; flex-wrap: wrap; gap: 2px; }
.mp-naipe-marcas i {
  font-style: normal; font-size: 10px; font-weight: 700; color: #fff; padding: 0 4px; border-radius: 3px; line-height: 15px;
}
.mp-naipe-heridas {
  display: inline-block; min-width: 1.3em; margin-right: 4px; padding: 0 3px; border-radius: 0.65em;
  text-align: center; background: var(--acento); color: #0E1420; font-style: normal; font-weight: 700;
}
.mp-naipe-heridas.herido { background: #E0A83C; }
.mp-naipe:hover:not(.activa) { --asoma: 58px; }
.mp-naipe.activa { --asoma: 72px; z-index: 1; border-color: var(--acento); box-shadow: 0 0 0 2px var(--acento); }
.mp-naipe.activa .mp-naipe-nombre { background: var(--acento); color: #0E1420; }
.mp-naipe.activado:not(.activa) { filter: brightness(0.55); }
.mp-naipe.incapacitado .mp-naipe-nombre { background: var(--error); color: #0E1420; text-decoration: line-through; }
.mp-mano.desplazable {
  display: flex; overflow-x: auto; overflow-y: hidden; padding: 0 12px;
  scrollbar-width: none; overscroll-behavior-x: contain;
}
.mp-mano.desplazable::-webkit-scrollbar { display: none; }
.mp-mano.desplazable .mp-naipe { position: relative; flex: none; }
.mp-mano.desplazable .mp-naipe + .mp-naipe { margin-left: -22px; }
.mp-modal { z-index: 70; }

/* Móvil de pie: los marcadores bajan bajo la carta, en fila que se desliza. */
@media (max-width: 760px) {
  .mp-centro { flex-direction: column; }
  .mp-marcadores {
    width: auto; flex-direction: row; flex-wrap: wrap; align-items: center;
    border-left: 0; border-top: 1px solid var(--linea); max-height: 38%; padding: 8px;
  }
  .mp-marcadores-nombre { flex-basis: 100%; font-size: 15px; }
  .mp-marcadores > * { flex: 1 1 140px; }
  .mp-fichas { flex-basis: 100%; }
  .mp-ronda { flex-basis: 100%; order: 1; }
  .mp-lateral button { padding: 10px 4px; font-size: 11px; }
}
/* Móvil tumbado: falta alto; todo se aprieta. */
@media (max-height: 500px) {
  .mp-barra { padding-block: 4px; }
  .mp-escena { padding: 4px; }
  .mp-mano { height: 64px; }
  .mp-naipe { --asoma: 34px; }
  .mp-naipe.activa { --asoma: 52px; }
  .mp-marcadores button { min-height: 32px; }
}

/* Por defecto la caja de corte es el propio dibujo escalado; "Seis por hoja"
   las sobrescribe desde el JS (ver print/formatos.js). */
.hoja-impresion {
  --celda-ancho: calc(70mm * var(--esc));
  --celda-alto: calc(121mm * var(--esc));
  --hueco: 3mm;
}
.hoja-impresion { display: none; }
@media print {
  body { background: white !important; margin: 0; }
  .app-visor, .portada, .detalle, .indice, .modal-fondo, .ampliacion, .mp { display: none !important; }
  .hoja-impresion { display: block !important; background: white; }
  /* La hoja ocupa EXACTAMENTE el ancho de la página, sea el que sea. En 100 %
     y no en 198 mm a propósito: los 198 salen de restar los 6 mm de @page, pero
     si en el diálogo los márgenes están en "Predeterminado" el navegador usa
     los del hardware, que suelen ser mayores; una hoja de 198 mm entonces no
     cabe, se sale por la izquierda y el navegador reescala el documento entero.
     Con 100 % no puede desbordar nunca, y el overflow recorta lo que se salga:
     un fallo visible y local en vez de uno global y silencioso —cartas más
     pequeñas de lo que dice el formato, con la causa lejos del síntoma.
     Solo las hojas de CARTAS: los resúmenes son A5 sobre A4 apaisado y miden
     otra cosa, aunque compartan el contenedor .hoja-impresion. */
  /* La contención va en cadena, de fuera adentro. Cada eslabón tiene tamaño
     propio y recorta: así ningún hijo puede ensanchar a su padre y, sobre todo,
     ninguno puede llegar hasta la página y hacer que el navegador reescale.
       .hoja-cartas  100 % de la página, recorta
       .hoja         100 % de la página, recorta
       .pagina       rejilla de pistas fijas, recorta
       .celda        64 × 117 mm, recorta
       la carta      70 × 121 mm con overflow:hidden en línea
     El eslabón que faltaba era el primero. */
  .hoja-cartas { width: 100%; box-sizing: border-box; overflow: hidden; }
  .hoja-cartas .hoja {
    width: 100%; height: 100vh; box-sizing: border-box; overflow: hidden;
    contain: layout paint;
  }
  .hoja { page-break-after: always; break-after: page; }
  .hoja:last-child { page-break-after: auto; break-after: auto; }
  /* overflow:hidden en la PÁGINA, no solo en la celda. Es el cinturón que
     impide que nada vuelva a ensanchar la hoja: basta con que un hijo se salga
     —el desvío de calibración del dorso, por ejemplo— para que el navegador
     decida que la página no cabe en el A4 y la encoja entera. */
  .pagina, .pagina-ficha { overflow: hidden; contain: layout paint; }
  /* Calibración de impresora. Casi ninguna centra el papel igual por las dos
     caras: si el anverso sale con 9 mm a la izquierda y 5 a la derecha, al
     voltear el folio el dorso necesita 5 y 9, o no cae detrás de su carta.
     Mueve SOLO las hojas de dorso; con 0 no hace nada. Lo elige el usuario por
     impresora en el diálogo de imprimir (print/impresoras.js), y llega como
     variable desde print/formatos.js. */
  .pagina-dorso, .pagina-ficha-dorso {
    transform: translate(var(--desvio-dorso-x, 0mm), var(--desvio-dorso-y, 0mm));
  }
  .pagina {
    display: grid;
    grid-template-columns: repeat(var(--cols, 2), var(--celda-ancho));
    grid-template-rows: repeat(var(--filas, 2), var(--celda-alto));
    gap: var(--hueco, 3mm); justify-content: center; align-content: start;
  }
  /* El diseño base ocupa 70×121 mm; el formato elegido lo encoge en bloque
     (--esc) sin rehacer la maquetación interna. La celda es la caja de corte y
     normalmente mide lo mismo que el dibujo; cuando mide más (--celda-alto),
     el sobrante se reparte arriba y abajo con --aire, que es el papel que
     necesita la plastificadora para sellar sin tocar el diseño. */
  /* El hijo va FUERA DEL FLUJO a propósito: transform no cambia el tamaño de
     maquetación: una carta escalada sigue midiendo 70 mm —y una ficha de datos
     girada, 121— dentro de una celda de 64. Con tres columnas eso hace que la
     página mida cientos de milímetros de más y el navegador la encoja entera
     para que quepa, que es exactamente el síntoma de "sale más pequeña de lo
     que dice el formato". En absoluto no ocupa sitio y la celda manda. */
  .celda { position: relative; outline: 0.2mm dashed #999;
    width: var(--celda-ancho); height: var(--celda-alto); overflow: hidden;
    contain: strict;
  }
  .celda > * {
    /* El !important no es pereza: CartaFace y CartaDorso fijan position:relative
       EN LÍNEA para su propio apilado interno, y un estilo en línea gana a la
       hoja. Sin esto la carta se queda en flujo y vuelve a ensanchar la página.
       Absoluto le sirve igual como bloque contenedor, así que su z-index sigue
       funcionando. */
    position: absolute !important; top: 0; left: 0;
    transform: translateY(var(--aire, 0mm)) scale(var(--esc)); transform-origin: top left;
  }
  /* Una ficha de datos se diseña apaisada (121 × 70). Girarla 90° la deja en
     70 × 121, la misma caja que el resto, y así entra en la rejilla de tres
     columnas al mismo tamaño que sus compañeras. El translateX de 70 mm la
     devuelve al sitio: al rotar sobre la esquina superior izquierda el bloque
     se va hacia la izquierda, y 70 mm es su nuevo ancho. */
  .celda-girada > * {
    transform: translateY(var(--aire, 0mm)) scale(var(--esc)) translateX(70mm) rotate(90deg);
  }
  /* EL DORSO MIDE LO MISMO QUE EL ANVERSO. Hubo un sangrado —el dorso 1 mm más
     grande por lado, para que un desvío de la impresora no dejara reborde
     blanco al cortar—, y en papel no salía bien: se probó y se quitó. Así que
     el dorso no tiene transform propia y hereda la de .celda > *; lo único que
     lo distingue es el desvío de calibración de .pagina-dorso. Si alguna vez
     vuelve el sangrado, tendrá que volver también el overflow:visible de la
     celda y el repintado de la línea de corte, que es lo que hacía falta para
     que el dibujo de más no tapara por dónde se corta. */
  /* El dorso de una ficha girada rota al REVÉS que su anverso (-90° en vez de
     +90°). Suena raro pero es lo que hace que, al dar la vuelta al papel, el
     dibujo del dorso quede en el mismo sentido que la cara: el giro del folio
     invierte uno de los dos ejes, así que las dos caras no pueden rotar hacia
     el mismo lado. El translateY de 121 mm es aquí lo que el translateX de
     70 mm es en el anverso: al rotar sobre la esquina, el bloque se va hacia
     arriba y hay que bajarlo su nuevo alto. */
  .celda-dorso.celda-girada > * {
    transform: translateY(var(--aire, 0mm)) scale(var(--esc))
      translateY(121mm) rotate(-90deg);
  }
  .pagina-ficha {
    display: grid;
    grid-template-columns: repeat(var(--cols-ficha, 1), calc(121mm * var(--esc-ficha)));
    grid-auto-rows: calc(70mm * var(--esc-ficha));
    gap: var(--hueco, 3mm); justify-content: center; align-content: start;
  }
  /* Las fichas se reducen además al 95% del diseño base (121×70 mm) para que
     quepan 4 por hoja A4 en vez de 3. */
  .celda-ficha {
    position: relative; outline: 0.2mm dashed #999;
    width: calc(121mm * var(--esc-ficha)); height: calc(70mm * var(--esc-ficha)); overflow: hidden;
    contain: strict;
  }
  .celda-ficha > * {
    position: absolute !important; top: 0; left: 0;
    transform: scale(var(--esc-ficha)); transform-origin: top left;
  }
  .celda-vacia { outline: none; }
  /* Testigo de escala: 50 mm reales impresos en cada hoja. Si la regla no mide
     50, el navegador ha reescalado la página y no tiene sentido medir nada más. */
  .regla-50 {
    display: inline-block; width: 50mm; height: 2mm; margin: 0 2mm -0.4mm 4mm;
    border: 0.3mm solid #999; border-top: none;
  }
  .regla-pie { font-size: 2.2mm; }

  /* Resúmenes: dos A5 verticales (140 × 198 mm) en fila sobre un A4 apaisado.
     No cuelgan de --esc; se imprimen a tamaño de diseño y se cortan por el
     medio. La rotación de la página la pone estilosResumen (ver abajo). */
  .pagina-a5 {
    display: grid;
    grid-template-columns: repeat(2, 140mm);
    grid-auto-rows: 198mm;
    gap: 4mm; justify-content: center; align-content: start;
  }
  .celda-a5 { width: 140mm; height: 198mm; overflow: hidden; }
  /* Colocación para doble cara: la página par se gira entera 180° sobre el
     centro del papel, no hoja a hoja. Por eso necesita el alto de la página
     (100vh) y recortar: sin alto propio la caja mide lo que su contenido y el
     giro la dejaría descolocada respecto al folio, que es justo lo que tiene
     que casar con la cara ya impresa. */
  /* La calibración de la impresora se aplica aquí igual que en las hojas de
     dorso del mazo, y por la misma razón: la cara B es la que se imprime sobre
     un folio ya volteado. El translate va ANTES del rotate para que sea en el
     marco de la página —lo que el usuario mide sobre el papel— y no en el
     marco ya girado, donde 7 mm a la derecha serían 7 a la izquierda. */
  .hoja-a5-girada {
    height: 100vh; box-sizing: border-box; overflow: hidden;
    transform: translate(var(--desvio-dorso-x, 0mm), var(--desvio-dorso-y, 0mm))
      rotate(180deg);
  }
  /* La plancha de fichas se estiliza fuera de @media print (ver arriba): es la
     misma en papel y en la ampliación de pantalla. */
}
`;

// Los resúmenes se imprimen en A4 apaisado, y @page no se puede acotar por
// selector: no hay forma de decir "esta página sí y esa no". La salida son dos
// pantallas que nunca se imprimen a la vez, así que basta con inyectar esta
// hoja *después* de la global cuando se está en el visor de resúmenes; la
// última regla @page que se declara es la que manda.
export const estilosResumen = `
@page { size: A4 landscape; margin: 6mm; }
`;
