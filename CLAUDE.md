# web-app — el visor de cartas de Kill Team

App estática (React + Vite) que muestra e imprime barajas de Kill Team. **No
contiene contenido**: las barajas y sus imágenes viven en el bucket `deck_assets`
de Appwrite y se editan en el repo hermano `app-write/` (ver
`../app-write/CLAUDE.md`). Aquí solo se toca el render, la navegación y la
impresión.

Todas las rutas y comandos son relativos a `web-app/`. Ver `README.md` para la
descripción funcional (filtros, índice, buscador, formatos de impresión).

## De dónde salen las barajas

- `src/appwrite.js` — cliente único de Appwrite. Exporta `listBucketFiles` (lista
  paginada del bucket), `fetchJsonFile` (descarga y parsea un JSON) y `fileUrl`
  (URL de vista de un fichero); además de la sesión: `login`, `register`,
  `sendVerification`, `completeVerification`, `requestAccessReview`, `logout`,
  y los derechos RGPD: `exportarMisDatos` y `borrarCuenta`.
- `src/data/decks.js` — `cargarBarajasRemotas()` lista los JSON del bucket,
  acepta cualquier `*.json`, los ordena con `ordenDeck()` y normaliza cada carta
  con `migrarCarta()`.
- `src/data/tipos-baraja.js` — el **tipo de baraja** (`reglas`, `equipos`,
  `campanas`, `resumenes`), que cada JSON declara en su raíz y que agrupa las
  barajas en la portada y en el selector. Sin campo o con un valor desconocido
  cuenta como `reglas`. Es otra cosa que `data/tipos.js`, que clasifica las
  cartas de dentro.
- `src/assets.js` — `assetUrl(fileId)` traduce a URL los IDs de Storage que traen
  los campos `icono`, `foto` e `imagen` de los JSON. **Ya no son rutas de
  fichero**: `sync-storage.mjs` (en `app-write`) las convierte en IDs al publicar.

Para cambiar el contenido de una carta no toques este repo: edita el JSON en
`../app-write/decks/` y publícalo con `node scripts/sync-storage.mjs` desde
`app-write/`. Aquí solo se cambia cómo se pinta.

`src/icons/` sí son locales: los iconos de tipo de carta (equipo, gambito,
personaje…) que forman parte de la maquetación, no del contenido. Ahí está
también `default.png`, el icono de las barajas que no traen el suyo; lo pone
`iconoBarajaUrl()` (`src/assets.js`) y solo se usa donde se **listan** barajas
—portada y selector—, nunca en el dorso de las cartas ni en las hojas de
impresión, que siguen con `assetUrl()` y sin icono si la baraja no lo declara.

## Acceso

Appwrite exige tres cosas para ver barajas, y `estadoParaUsuario()` en
`src/App.jsx` las refleja en pantallas distintas:

1. Sesión iniciada (si no: `login`).
2. `emailVerification === true` (si no: `no-verificado`; el enlace del email
   vuelve con `?verify=1&userId=…&secret=…` y lo resuelve
   `procesarVerificacionPendiente()`).
3. Label `aceptado` en el usuario (si no: `pendiente`, con el botón que ejecuta la
   Function `notify_verified_user`).

El bucket también está protegido con `read("label:aceptado")`, así que la
restricción no depende solo de este frontend.

Configuración por variables Vite; hay defaults en `src/appwrite.js` y la
plantilla en `.env.example`:

    VITE_APPWRITE_ENDPOINT
    VITE_APPWRITE_PROJECT_ID
    VITE_APPWRITE_ASSETS_BUCKET_ID
    VITE_APPWRITE_REVIEW_FUNCTION_ID
    VITE_APPWRITE_DELETE_ACCOUNT_FUNCTION_ID
    VITE_APPWRITE_PARTIDAS_FUNCTION_ID

## Privacidad (RGPD)

La app trata datos personales (cuentas, solicitudes de acceso, bandas, mazos,
impresiones), así que cumple lo básico del RGPD y **hay que mantenerlo al
cambiar qué se guarda o a quién se manda**:

- `viewer/PoliticaPrivacidad.jsx` es la información del art. 13. Se abre desde
  la pantalla de acceso (registrarse exige marcar que se ha leído) y desde el
  menú de usuario. Una tabla nueva, otro proveedor de login o un servicio
  externo nuevo obligan a cambiar el texto y `REVISION_POLITICA`
  (`src/privacidad.js`). Responsable y contacto salen de
  `VITE_PRIVACIDAD_RESPONSABLE` y `VITE_PRIVACIDAD_CONTACTO` (en Pages, de las
  variables del repo `PRIVACIDAD_*`); sin ellas la política sale con un aviso.
- «Mis datos y privacidad» (`viewer/DialogoMisDatos.jsx`, desde `MenuUsuario`)
  descarga un JSON con todo (`exportarMisDatos()`) y borra la cuenta
  (`borrarCuenta()`, que ejecuta la Function `delete_account` de `app-write`).
  **Una tabla nueva con datos de usuario** tiene que entrar en los dos: en
  `exportarMisDatos()` y en `USER_TABLE_IDS` de esa Function.
- Nada de recursos de terceros en tiempo de carga: las fuentes van
  empaquetadas con `@fontsource` (importadas en `main.jsx`) en vez de Google
  Fonts, que recibía la IP de cada visitante. Ni analítica ni cookies que no
  sean imprescindibles; si algún día las hubiera, necesitarían consentimiento.

## Mapa de `src/`

    App.jsx              estado y composición del visor, y las pantallas de acceso
    appwrite.js          cliente de Appwrite: sesión, Storage y Functions
    assets.js            IDs de Storage -> URL
    estilos.js           estilos globales (pantalla + @media print)
    estado-url.js        lectura y escritura del hash de navegación
    icons/               iconos locales de tipo de carta
    data/tipos.js        tipos de carta, arquetipos y constantes de maquetación
    data/tipos-baraja.js tipos de baraja y agrupación para portada y selector
    data/decks.js        carga remota y normalización de las barajas
    data/versiones.js    historial de erratas: qué cartas cambiaron y en qué
    data/impresiones.js  qué barajas y versiones tienes en papel, y qué falta
    cards/               render de la carta (anverso, dorso, texto, iconos)
    cards/IconoArma.jsx  proyectiles o espada delante de cada fila de arma
    print/               formatos, hojas A4 y diálogo de impresión
    print/HojaA5.jsx     hoja de resumen (140 × 198 mm), y su paginado en HojasResumen.jsx
    viewer/              barra superior, tira, índice, buscador, detalle y narración
    viewer/Ampliacion.jsx  capa de lectura (marco y scroll) para hojas y fichas
    viewer/DialogoVersiones.jsx  qué cartas han cambiado, la vieja y la nueva en pareja
    viewer/ConfirmarImpresion.jsx  «¿ha salido bien?», para apuntar la tirada
    viewer/Portada.jsx   índice de barajas por tipo (la pantalla de entrada)
    viewer/SelectorBarajas.jsx  popup anidado de la barra para cambiar de baraja
    viewer/useDock.js    magnificación por distancia al puntero
    viewer/Liga.jsx      calendario de partidas, clasificación, torneos y ligas
    data/liga.js         liga activa, clasificación y agrupación del calendario
    data/marcadores.js   marcadores de reglas (orden, activación, heridas, ofuscado…) para la partida
    data/partidas.js     modelo de la mesa: liga (fila de `partida_estados`) y libres (`usePartidas()`)
    viewer/Partidas.jsx  sección «Partidas»: lista y montaje de una partida
    viewer/ModoPartida.jsx  la partida en la mesa: carta, marcadores, mano y barajas auxiliares
    viewer/MesaLiga.jsx  la mesa de una partida de liga: carga, guardado, turno y cierre

## Resúmenes de reglas

Las barajas de tipo `resumenes` no traen `cartas` sino `hojas`: hojas **A5
verticales de 140 × 198 mm** para consulta en mesa, no un mazo. `App.jsx` ramifica
en `esResumenes(mazo.tipo)` y pinta `viewer/VisorResumenes.jsx` (previsualización
a escala + selección) en lugar de la tira y el detalle. Se imprimen **dos en fila
sobre un A4 apaisado**, para cortar por la vertical central, con
`print/HojasResumen.jsx` y la rejilla `.pagina-a5`.

Imprimir abre `print/DialogoImpresionResumen.jsx`, el gemelo del diálogo del
mazo: misma selección (títulos o miniaturas, con `.sel-a5` para reducir la hoja
al 18 %) y misma ayuda de ajustes, pero **una hoja A5 no tiene tamaños que
elegir**, así que en el sitio del formato va la casilla **«colocar para imprimir
a doble cara»**. Marcada, `HojasResumen` gira 180° las páginas **pares**
(`.hoja-a5-girada`) para la segunda pasada: imprimir las pares, girar el taco por
el lateral, y volver a lanzar las impares. El giro es de la página entera sobre
el centro del papel —por eso la regla necesita `height: 100vh`—, no hoja a hoja.

**Y cambia el orden de las hojas**, que es la otra mitad del asunto: lo que se
corta es una tarjeta de dos caras, y las dos caras de una tarjeta no están una al
lado de la otra sino una detrás de la otra. `paginar()` reparte cada grupo de
cuatro entre las dos caras del mismo folio —`1 | 3` delante, `4 | 2` detrás—, de
modo que al cortar por la vertical central cada A5 lleva la hoja *n* por una cara
y la *n+1* por la otra. En orden de envío eso es 1, 3, 4, 2, 5, 7, 8, 6… La cara
B va **cruzada** porque el giro de 180° cambia de lado sus dos hojas; sin cruzar,
detrás de la 1 caería la 4. Las ranuras que sobran en el último grupo se
devuelven como `undefined` y se pintan como celda vacía: colapsarlas movería a su
compañera al lado que no es. El diálogo cuenta páginas con esa misma función, no
dividiendo entre dos.

La previsualización está al 55% y ahí no se lee: **al pulsar una hoja se abre
ampliada** (`viewer/HojaAmpliada.jsx` sobre `viewer/Ampliacion.jsx`), ajustada al
ancho disponible y con el resto de la hoja abajo, para leerla desplazándose. La
escala se **mide** —`clientWidth` de la caja entre `offsetWidth` de la hoja sin
escalar—, no se convierte de mm a px, que depende del zoom del navegador. El
ancho se topa en 860 px (`.ampliacion-caja`): estirar un A5 a un monitor entero
se lee peor. Pulsar la hoja no cambia la selección de impresión; eso sigue siendo
la casilla.

`print/HojaA5.jsx` es a la hoja lo que `cards/CartaFace.jsx` a la carta: la pinta
a tamaño de diseño y quien la muestre la escala en bloque. Reutiliza `LineasTexto`,
así que el texto de un bloque se escribe con el mismo mini-lenguaje que el cuerpo
de una carta. La medida no es A5 exacta a propósito: dos hojas de 148 × 210 no
caben en un A4 apaisado con los 6 mm de margen de `@page`. **El cuerpo recorta lo
que sobra sin avisar**; el arreglo es partir la hoja, no encoger el texto.

**`compacto: true`** en una hoja cambia la escala de todo su cuerpo (constantes
`NORMAL` y `COMPACTO` en `HojaA5.jsx`). `medir-hojas.mjs` replica esa escala, así
que la estimación sigue valiendo con la hoja compactada.

**Negrita y subrayado** los resuelve `conMarcas` (`cards/texto.jsx`): `**x**` y
`__x__`, anidables, sobre cualquier texto de autor —`LineasTexto` y sus tablas,
más `revelado`, `flavor` y el `pie` de una hoja—. Solo cuenta el par: un
asterisco suelto se imprime literal, porque las barajas los usan como llamada a
nota al pie. El regex se construye en cada llamada a propósito; uno compartido
con `/g` guardaría `lastIndex` y la recursión se lo pisaría al bucle exterior.

**Las tablas** las pinta `TablaTexto` (`cards/texto.jsx`) a partir de líneas
consecutivas que empiezan por `|`. Reparte el ancho con la primera columna a
`1.3fr` y las demás a `1fr`, salvo que la **fila de cabecera** lo pida de otro
modo: cada `+` en una celda de cabecera suma `1fr` y cada `-` resta `0.4fr`
(mínimo `0.4`), y las columnas con `+` se alinean a la izquierda. Los sufijos se
leen y se borran solo en la cabecera, así que un `5+` de una celda de datos no se
confunde con una marca. Lo usan tanto las cartas como las hojas de resumen.

**La rotación de la página.** `@page` no admite selector: no hay forma de decir
«esta página apaisada y esa vertical». La global de `estilos.js` deja A4 vertical
para las cartas, y el visor de resúmenes inyecta detrás `estilosResumen`, que
vuelve a declarar `@page` en `landscape`. Funciona porque las dos pantallas nunca
se imprimen a la vez y gana la última declaración. Si algún día hubiera que
imprimir cartas y resúmenes de una tirada, esto deja de valer y habría que pasar
a páginas con nombre (`@page resumen { … }` + `page: resumen`).

Para el formato del JSON, ver `../app-write/CLAUDE.md`.

## El icono de tipo de arma

La tabla de armas de una ficha de datos abre cada fila con el mismo símbolo que
las tarjetas oficiales: **tres proyectiles** si el arma es a distancia, **una
espada** si es de combate. Lo pinta `cards/IconoArma.jsx` a partir del campo
`tipo` de cada arma (`"distancia"` / `"combate"`), que rellena
`clasificar-armas.mjs` en `app-write` leyendo el icono del PDF —no está en el
texto—.

Va en **SVG dibujado aquí**, no como imagen del bucket: es maquetación, como los
iconos de `src/icons/`, así que se imprime a cualquier tamaño sin pixelarse y
toma el color del arquetipo de la carta.

**La columna solo existe si la baraja trae el campo.** `CartaFace` mira si
alguna arma lo declara y solo entonces añade la pista de 5,8 mm a la rejilla;
una baraja anterior se maqueta exactamente igual que antes en vez de estrechar
el nombre del arma para reservar un hueco que quedaría vacío.

**Y el campo tiene que pasar por `migrarCarta`** (`data/decks.js`), que es donde
esto se rompe. `migrarCarta` no copia la carta: **reconstruye** `armas` y
`acciones` campo a campo, así que una clave nueva del JSON que no esté en esa
lista se pierde entre el fichero y el render, y el síntoma es que la baraja tiene
el dato y la carta sale como si no. Al añadir un campo a un arma, a una acción o
a una carta, añádelo también ahí. Le ha pasado a `tipo` y a `retirada`.

## Fichas

Una baraja puede traer un bloque `fichas` con las piezas recortables. La plancha
la pinta `print/HojaFichas.jsx` a tamaño real (en mm, sin `--esc`), y hay tres
formas de ver lo que trae la baraja: la **carta de guía**, el botón **Fichas** de
la barra (`viewer/FichasAmpliadas.jsx`, la plancha sobre papel blanco) y la
casilla del diálogo de imprimir.

**La carta de guía la genera `conGuiaDeFichas()` (`data/decks.js`)**, no el JSON:
una baraja que declara `fichas` gana una carta con una entrada por pieza
distinta y su cantidad, que pinta `cards/GuiaFichas.jsx` dentro de `CartaFace`.
Las barajas de banda traen una carta «GUÍA DE FICHAS Y MARCADORES» con una
imagen de relleno en el cuerpo; cuando el título encaja, la generada **ocupa su
sitio** —conservando su id, que puede estar en una URL— en vez de añadirse
detrás. Sin esa carta los tokens no se ven en ninguna parte del visor: solo
existen como una casilla del diálogo, y para marcarla ya estás decidiendo qué
imprimir sin haber visto lo que hay.

Una ficha de `texto` sale con la **silueta de segmento** de las fichas oficiales
de facción. `forma: "circulo"` la cambia por un disco: es para lo que representa
un punto del tablero y no un estado de un operativo —los puntos de despliegue de
JcE—. Sin el campo, segmento; `invertido` funciona con las dos formas.

Las piezas se encogen según cuántas distintas haya (`medidas()` en
`GuiaFichas.jsx`): con más de veinte —los números de agente del mazo universal—
se renuncia a la etiqueta, porque el dibujo ya es el número. La proporción entre
tamaños sí se respeta: un marcador de 25 mm se ve mayor que una ficha de 20. Es la misma plancha en los dos sitios, así que sus estilos
(`.rejilla-fichas`, `.ficha-corte`, `.ficha-texto`, `.pie-fichas`,
`.etiqueta-hoja`) viven **fuera** de `@media print`; moverlos dentro rompería la
pantalla. El botón sale en el visor normal y en el de resúmenes, y mirar las
fichas no las mete en la impresión: eso sigue siendo `incluirFichas`.

## Miniaturas de papel

Una `datacard` puede traer `miniaturas`: fotos de la miniatura del operativo
recortadas por su silueta, para plantar sobre la mesa en partidas de prueba sin
las miniaturas pintadas. Cada foto declara `modo` (`"color"` o `"bn"`, ver
`../app-write/CLAUDE.md`); es contenido opcional que aporta quien monta la
baraja, no algo que salga de un PDF de reglas.

**Botón aparte de imprimir**, no una casilla del diálogo del mazo: pedir
"solo blanco y negro" o elegir qué unidades entran es una decisión de esta
tirada, no de la baraja, y mezclarlo con «imprimir cartas» habría forzado a
decidir las dos cosas a la vez. Sale en la barra (`hayMiniaturas`) solo si
alguna carta trae `miniaturas`, y abre `viewer/DialogoImprimirMiniaturas.jsx`.

**Dos pasos.** El primero decide **qué unidades entran**. La casilla "solo
blanco y negro" fija el modo pedido; una unidad sin foto de ese modo pero con
foto del otro no se descarta en silencio ni se cuela con el modo que no se
pidió: sale con un aviso (`.aviso-fila`) y un botón para usarla igualmente, que
por defecto está sin marcar (se descarta) — porque callarse y usar cualquier
foto sería mezclar sin avisar lo que el usuario pidió separado. El segundo paso
deja elegir, por unidad, **cuál foto** entra cuando hay más de una del mismo
modo (poses distintas). No hay paso 3: el botón de imprimir del segundo paso ya
llama a `window.print()`.

`print/HojasMiniaturas.jsx` pinta la plancha ya resuelta —qué unidad con qué
imagen—, igual que `HojaFichas` pinta la de fichas: una pieza por caja, con
contorno de corte. La caja **no tiene un tamaño fijo compartido**, a
diferencia de una ficha: cada foto declara su propio `alto` en cm
(`data/decks.js`, ver `../app-write/CLAUDE.md`), porque un operativo grande y
uno normal no pueden salir recortados a la misma altura sin que el proxy
engañe sobre la mesa. La caja es cuadrada —mismo ancho que alto— y
`object-fit: contain` encaja la foto sin deformarla; de sobra para una figura
de pie, que es más alta que ancha. Comparte con `HojaFichas` la etiqueta de
hoja y el pie (`.etiqueta-hoja`, `.pie-fichas`), fuera de `@media print`; su
propia clase es `.miniatura-corte`.

**Solo una plancha de impresión a la vez.** `HojasImpresion` (las cartas del
mazo) y `HojasMiniaturas` comparten `.hoja-impresion`, y las dos a la vez
imprimirían el mazo entero cuando lo que se pidió fue solo las miniaturas. Por
eso `App.jsx` monta una u otra, nunca las dos: mientras haya una plancha de
miniaturas resuelta (`planchaMiniaturas`), esa es la que se imprime. El diálogo
resuelve la plancha con `flushSync` antes de llamar a `window.print()` —igual
que la transición de vista de la carta grande (`conTransicion`)—, porque
`window.print()` es síncrono y usa el DOM tal como está en ese momento; sin
`flushSync` imprimiría la hoja de la tirada anterior, no la que se acaba de
resolver.

## Fichas cenitales

Discos de peana con la foto de cada agente, para jugar sobre la escenografía 2D
de papel, y una **hoja de control de escuadra** con los mismos agentes. Se
imprimen desde el **diálogo de banda** (`viewer/DialogoFichasCenitales.jsx`), no
desde el de imprimir: ahí se decide por agente cuántos y cómo se llaman, que es
una decisión de la banda y no de la baraja. El diálogo lo abren «Crear banda» y
los botones de las bandas guardadas (ver «Bandas privadas»); las opciones de
impresión van **plegadas al pie** (`<details class="cenital-imprimir">`), porque
lo principal del diálogo es guardar la banda.

El diálogo enseña un operativo por título —la ficha de continuación repite
título— con un contador **sin tope** (30 por operativo, contra dedazos):
`cantidadMaximo` (el `cantidad-maximo` del JSON) solo se enseña como lo que
admite el comando y avisa al pasarlo, porque JcE y escenarios piden más. Cada
copia lleva un campo de nombre con las sugerencias de `nombresSugeridos` en un
`datalist`; vacío, toma la primera sugerida que no use ya otra ficha de la
escuadra, y agotadas, el nombre del operativo numerado. Y la escala:

- **28 mm**: peana estándar de 32 mm.
- **15 mm**: esa peana al 53,15 % (17 mm), la escala de las láminas de
  escenografía de `app-write/impresion/15mm/`. La constante de
  `print/HojasCenitales.jsx` tiene que casar con `ESCALAS` de
  `app-write/scripts/generar-escenografia.mjs`.

`print/HojasCenitales.jsx` pinta la plancha resuelta: el disco lleva la `foto`
de la ficha de datos recortada con su **encuadre** (`fotoCentro`, porcentajes de
`object-position` que calcula `centrar-fotos.mjs` en app-write) y el nombre en un
**banner curvo** que sigue el borde del disco por abajo (`BannerCurvo`: una franja
y un `textPath` en un SVG de 100 × 100 sobre el disco, igual en proporción a 15 y
a 28 mm). Un nombre que no cabe en el arco se comprime con `textLength` en vez de
cortarse. Sin foto, las iniciales. El encuadre va en el estilo y no se calcula al
cargar la imagen a propósito: `window.print()` no espera a las imágenes, y un
encuadre calculado en `onLoad` llegaría después de imprimir. `FotoEncuadrada` es
la misma pieza en el disco y en el retrato del diálogo.

**Qué partes salen lo decide el diálogo**, con tres casillas y un desplegable
que viajan en la plancha (`agentes`, `tokens`, `control`, `estiloControl`):

- **Hoja de control de escuadra**, marcada por defecto.
- **Tokens de escuadra**: las piezas del bloque `fichas` de la baraja (las de
  `HojaFichas`, con `PiezaFicha` y `copiasDeFichas`), encogidas por el `factor`
  de la escala: al 100 % en 28 mm y al de las láminas en 15 mm. El margen de
  corte (`SANGRE_MM`) no se encoge. Solo se ofrece si la baraja trae `fichas`.
- **Solo la hoja de control**: deja fuera discos y tokens sin desmarcar las
  otras casillas, que vuelven como estaban al quitarla. Los agentes se siguen
  eligiendo: son las filas de la hoja.

La hoja de control tiene cuatro estilos (`ESTILOS_CONTROL`):

- **Para escribir** (`ControlEscuadra`): una fila por agente con LPA, MOV y
  SALV, una casilla por herida —sombreadas las que lo dejan herido, por debajo
  de la mitad—, orden, activado e incapacitado.
- **Tablero** (`ControlTablero`): el disco del agente como icono de VTT dentro
  de un **anillo de huecos con forma de segmento**, porque los tokens de estado
  de Kill Team no son redondos: son segmentos de corona (`SEGMENTO` en
  `HojaFichas.jsx`) hechos para rodear una peana, y el lado estrecho va hacia el
  icono. `geometriaAnillo()` saca todo del tamaño del token (`fichas.mm`, o 20
  mm si la baraja no trae, por el `factor`): los lados de la silueta convergen a
  0,99 veces ese tamaño, que es el radio natural donde empieza el anillo (o más
  afuera si el icono bajaría de 20 mm), con 0,82 de fondo y 0,84 de ancho por
  fuera, más holgura. El icono llena lo que queda dentro. Debajo, nombre,
  características y heridas. Orden y estado no llevan casillas: son los tokens.
- **Icono, anillo y ficha** (`tarjeta`, `LineaConFicha`): un agente por línea, en **un recuadro**
  del color de su arquetipo que envuelve el anillo, las heridas y sus datos.
  **No es la carta pegada**: la barra del título no lleva foto (ya está en el
  icono) sino el nombre del agente, con el operativo de subtítulo; y las armas y
  habilidades de todas sus cartas —la `datacard` y su continuación, las que
  reúne `operativosDe()` en `datos`— van en **una sola tabla y un solo cuerpo a
  dos columnas**, sin recuadro interno ni alto fijo: un operativo con muchas
  reglas alarga su línea en vez de salir en dos fichas. Los cuadros de
  atributos, la tabla de armas y el recuadro de acción son los de `CartaFace`
  (`AtributosFicha`, `TablaArmas`, `RecuadroAccion`, exportados de allí), así
  que se leen igual que en la carta; si cambian en la carta, cambian aquí.

- **Cartas de póquer para pinzas** (`carta`, `TarjetasControl`): el formato de
  la prueba B descrito debajo, elegido como hoja de control desde el desplegable.

**Todo en un solo flujo, sin saltos de página forzados**: discos, tokens y hoja,
en ese orden y faltando los que no se pidan; una escuadra corta sale en un
folio. El aire entre partes va entre hermanos (`.hoja-cenitales > * + *`) porque
cualquiera puede ser la primera. El navegador corta donde haga falta y
`break-inside: avoid` impide partir un disco, una fila o un anillo; la cabecera
de la tabla se repite en cada página.

**Bandas de ANJ.** Las fichas genéricas de JcE (Tropa, Recio, Pesado…) no son
de ninguna facción y traen `familiaFotos` (el `familia-fotos` del JSON): una
foto por familia —tiránidos, orkos, necrones…—. Si algún operativo la trae, el
diálogo añade el desplegable **Familia de fotos** y los operativos que tengan
esa familia salen con su foto; los demás, y la opción «Sin familia», con la
`foto` de siempre. Así una misma ficha de ANJ imprime una banda de orkos o una
de tiránidos.

Como las miniaturas, `App.jsx` monta esta plancha **en lugar** de las hojas de
cartas mientras haya una resuelta (`planchaCenitales`), y el diálogo la
resuelve con `flushSync` antes de `window.print()`. No se apunta en el registro
de impresiones: no son cartas.

### Pruebas de control en mesa

`print/TarjetasControl.jsx` contiene dos formatos de prueba para llevar el
estado de cada agente sin fichas sueltas encima de la tarjeta grande. El
diálogo ofrece el B mediante el estilo `carta`; el A queda en el componente,
sin selector en el diálogo. Todo en mm reales: son piezas de jugador y no
escalan con 15/28 mm.

- **A · carta de 80 × 120 mm y portacartas troquelado.** La carta lleva una
  rejilla de heridas (casillas de 6 mm, hasta 11 por fila) y cuatro pozos de
  14 mm (orden, activado y dos de facción); el texto ocupa el resto. El
  portacartas son tres capas para pegar en cartón: marco con ventanas encima de
  esos huecos, separador en U (la ranura de la carta) y base. Carta y marco
  comparten las constantes `A_*`: si se mueve un hueco en una, se mueve en la
  otra. Las fichas de facción de los pozos son `PiezaFicha` a 13,2 mm, con su
  silueta.
- **B · carta de póquer (63 × 88 mm)** con la pista de heridas en el borde
  derecho, para una pinza, y fichas rectangulares de 11 × 18 mm en tiras que se
  doblan sobre una pinza pequeña: Combatir/Ocultarse y Listo/Activado, una cara
  por estado; las de facción, con su imagen por los dos lados.

Armas, reglas y acciones salen de `datos` (todas las cartas del agente juntas) y
se cortan si no caben: son pruebas de formato, no sustitutos de la ficha.

## Bandas privadas

En la fila de acciones del visor (`BarraSuperior`, solo si la baraja tiene
alguna `datacard`) va un grupo aparte y rotulado, **«Mis equipos»**
(`.grupo-equipos`), con «Crear banda» y un botón por cada banda del usuario
sobre esa baraja; las herramientas de ver la baraja (índice, fichas,
miniaturas, actualizaciones, buscador) van en `.grupo-baraja`, y contador e
«Imprimir…» a la derecha. En móvil el grupo de equipos baja a su propia línea.

`App.jsx` pide las bandas con `listarBandas()` al abrir la baraja
—no una vez por sesión, para recoger lo cambiado en «Mis operadores»— y filtra
por `faccion === mazoActivo` en cliente; un error deja la lista vacía sin
estorbar al visor. «Crear banda» abre `viewer/DialogoFichasCenitales.jsx` vacío;
una banda, el mismo diálogo con su selección.

«Guardar como banda» (botón principal del diálogo) abre
`DialogoGuardarBanda.jsx` para pedir el nombre. Guarda la selección exacta,
incluidos los nombres sugeridos resueltos, sin imprimir ni cerrar la selección.
Un error conserva el diálogo abierto para reintentar; el éxito se confirma
después de recibir la fila de Appwrite. Tras crearla, el diálogo **sigue con la
banda creada** (`onGuardarBanda` devuelve la banda normalizada): adopta los IDs
de miembro que puso `crearBanda()` y el botón pasa a «Guardar cambios», así que
volver a guardar actualiza en vez de duplicar. La barra la añade al momento.

`crearBanda()` (`src/appwrite.js`) obtiene el propietario de `account.get()`.
La tabla `kt_cartas.bandas` tiene `rowSecurity: true`, solo permite crear a
usuarios aceptados y concede lectura, actualización y borrado al dueño de cada
fila. No hay permisos de lectura o escritura globales. El ID de tabla se puede
configurar con `VITE_APPWRITE_BANDAS_TABLE_ID`.

Cada banda guarda `nombre`, `faccion` (clave de la baraja), `familia` de fotos
para ANJ y `operadores`: un array de cadenas JSON con `id` propio de cada copia,
`cartaId`, `titulo` y `nombre`. `data/bandas.js` valida estos datos; no se copian
reglas ni imágenes. El `$id` de la banda y los IDs de sus miembros permiten
asociar partidas y cambios en futuras tablas, que deberán repetir los permisos
privados en cada fila: un `bandaId` por sí solo no concede ni restringe acceso.
La navegación principal tiene dos secciones, «Barajas» y «Mis operadores»,
con una cabecera común en `viewer/CabeceraPrincipal.jsx`. «Mazos de impresión»
queda como acción de la cabecera en ambas. «Mis operadores» abre
la sección `viewer/MisEquipos.jsx` (`#equipos=1`), con las tarjetas de la portada
agrupadas por la clave `faccion` guardada y el icono de su baraja. Consulta las
bandas al entrar y contempla carga, lista vacía, error y reintento.
`listarBandas(userId)` pagina con cursor y filtra por propietario; la seguridad
por fila sigue siendo la que restringe el acceso.

Pulsar una banda abre el diálogo cenital con su familia, cantidades y nombres
guardados. `seleccionDeBanda()` resuelve cada miembro por `cartaId` y conserva
su ID aunque cambie el título de su carta. «Guardar cambios» llama a
`actualizarBanda()` para reemplazar los datos de la misma fila, conservando
facción, propietario y permisos, y refresca su tarjeta. Los nuevos miembros
reciben un ID propio. Si falta una carta, se avisa y se bloquea el guardado
para evitar perder miembros; si falta toda la facción, la tarjeta sigue visible
pero no abre el diálogo. La impresión sustituye a las hojas de barajas y usa
`flushSync` antes de `window.print()`.

Comprobaciones: `node --test src/data/bandas.test.mjs` valida datos y esquema.
Para probar el SDK sobre HTTP sin escribir datos reales:

    postman simulation run postman/simulations/bandas.sim.yaml --port 4900 --output ndjson --no-history
    BANDAS_SIM_URL=http://127.0.0.1:4900/appwrite/v1 node --test src/data/bandas-api.test.mjs

La simulación modela la sesión, el alta, la actualización y el listado de bandas según el SDK y el
esquema local; comprueba permisos enviados, filtros, paginación y errores 401/404. No sustituye una
prueba de aislamiento entre dos usuarios contra Appwrite real.

## Liga: partidas programadas, torneos y clasificación

Sección «Liga» (`viewer/Liga.jsx`, `#liga=<pestaña>`): el calendario compartido
de quién juega contra quién, la clasificación y los torneos. **No es la mesa de
juego**: eso es la sección «Partidas» (`data/partidas.js`, `ModoPartida`), que
lleva las cartas y los marcadores de un jugador. Se tocan en un punto: el estado
de los operativos de cada jugador durante una partida de liga (ver abajo).

Pestañas: `calendario`, `clasificacion`, `torneos`, `torneo:<id>` y, para
masters, `ligas`. La pestaña «Liga» de `CabeceraPrincipal` navega por hash si no
recibe `onLiga`, así que las demás secciones no tienen que conocerla.

**Tablas** (todas en `kt_cartas`, lectura para `label:aceptado`):

| Tabla | Quién escribe | Qué guarda |
| ----- | ------------- | ---------- |
| `jugadores` | Function `partidas` (`perfil`, `baja`) | `$id` = `userId`, `nombre` de jugador |
| `ligas` | `label:master`, directo | `nombre`, `inicio` |
| `torneos` | `label:master`, directo | `nombre`, `descripcion`, `inicio` |
| `partidas` | Function `partidas` | jugadores A/B, `fecha`, `lugar`, `estado`, facción y banda de cada lado, `turno`, puntos, `cerrada` |
| `partida_estados` | el propio jugador, directo | una fila por jugador y partida (`<partidaId>_a` / `_b`), `estado` JSON |

**Por qué una Function.** Una partida es de dos personas y de los masters, y
Appwrite no deja que un cliente conceda permisos de fila a otro usuario. Además
quién cierra y con qué puntos decide la clasificación: si los jugadores pudieran
editar la fila, cualquiera se apuntaría una victoria. `accionLiga(accion, datos)`
(`src/appwrite.js`) ejecuta la Function; sus reglas están en
`../app-write/functions/partidas/src/reglas.js`, y `data/liga.js` solo decide qué
botones enseñar (`puedeGestionar`). Si cambia una regla, cambia allí.

Ciclo: `pendiente` → (cada jugador elige facción; un master puede por los dos) →
`empezar` → `en_curso` (con `turno`) → `cerrar` con los puntos de cada uno →
`cerrada`. `cancelar` desde pendiente o en curso. Cierran los dos jugadores o un
master. Un jugador crea partidas sueltas en las que juega; las de torneo, y las
de otros, solo un master.

**Clasificación.** La liga activa es la de inicio más reciente de las ya
empezadas (o la próxima si ninguna ha empezado), y dura hasta el inicio de la
siguiente. Cuentan las partidas `cerrada` cuya `fecha` cae en ese periodo, se
jueguen sueltas o en torneo. Orden: victorias, menos derrotas, diferencia de
puntos, nombre (`clasificacion()` en `data/liga.js`). El detalle de un torneo
usa la misma tabla con sus partidas.

**Estado de operativos (para la mesa de juego).** Al empezar, la Function crea
`partida_estados/<partidaId>_a` y `_b` con `update` solo para su jugador; al
cerrar o cancelar se lo quita y el estado queda congelado. La mesa guarda con
`guardarEstadoJugador(partidaId, lado, estado)`: `estado` es libre (lo define
`ModoPartida`), se guarda como JSON de hasta 64 KB, y el rival puede leerlo.
El turno compartido no va ahí sino en `partidas.turno`, con la acción `turno`.

**Privacidad.** Es lo único de la app que ven otros usuarios: apuntarse es
explícito («Apuntarme» con un nombre de jugador, nunca el email) y la política
lo dice. `exportarMisDatos()` incluye perfil, partidas y estados; al borrar la
cuenta `delete_account` borra `jugadores` y `partida_estados` y **anonimiza** sus
partidas (su lado pasa a `"eliminado"`, `JUGADOR_ELIMINADO`) para que el rival
conserve el resultado. La clasificación ignora ese lado.

El label `master` se pone a mano en la consola de Appwrite, como `aceptado`.

Comprobaciones: `node --test src/data/liga.test.mjs` aquí, y
`npm test` en `../app-write/functions/partidas/` para las reglas.

## Mazos de impresión

Listas de cartas **de varias barajas** que el usuario arma para reimprimir de
una tacada: una carta que se ha estropeado, otra que se ha quedado
desactualizada. Sin ellos, reimprimir tres cartas de tres facciones son tres
tiradas y tres hojas casi vacías.

Viven en Appwrite, no en `localStorage`, para que el mazo sea el mismo en el
portátil y en el móvil que tienes al lado de la impresora: tabla `print_decks`
de `kt_cartas`, una fila por mazo, con `rowSecurity` y permisos por fila (solo
su dueño lee, cambia y borra). El cliente está en `src/appwrite.js`
(`listarMazosImpresion`, `crearMazoImpresion`, `guardarMazoImpresion`,
`borrarMazoImpresion`) y **la tabla hay que publicarla** desde `app-write/` con
`appwrite --all --force push tables`; hasta entonces la pantalla avisa de que
falta en vez de dar un error suelto.

`data/mazos-impresion.js` tiene el modelo y el hook `useMazosImpresion()`. Un
mazo guarda **referencias**, no copias: `"faccion:novitiates|c12"`. Es lo que
hace que una carta corregida en su JSON salga corregida al reimprimirla, que es
justo para lo que existe el mazo. El precio es que una carta puede desaparecer
de su baraja —al reeditarla se renumeran los ids—; esa referencia queda
huérfana, y la pantalla la enseña con su id para poder quitarla a sabiendas, en
vez de desaparecer en silencio y descuadrar el recuento.

La pantalla es `viewer/MazosImpresion.jsx` (`#imprimir=<id>`, y `#imprimir=1` la
lista), y se llega desde la portada. Las cartas se añaden con el popup
`viewer/AnadirAMazo.jsx`, que abren el detalle de una carta («A imprimir…») y el
diálogo de imprimir con lo que esté marcado. Añadir no duplica: un mazo es una
lista de qué reimprimir, y pedir dos veces la misma carta es un descuido.

Imprimir reutiliza `DialogoImpresion` y `HojasImpresion` tal cual —formato,
dorsos, calibración—, con una diferencia: cada carta se lleva su baraja en
`origen`, y `dorsoDe()` pinta **el dorso de su baraja**, no uno común. En un mazo
mezclado no hay nombre ni icono compartido que poner detrás. Por lo mismo, el
`id` de una carta dentro del mazo es su referencia entera: dos barajas usan `c3`
las dos, y las hojas necesitan ids únicos dentro de la tirada (y así comparten
sin chocar el registro de exclusiones con las cartas de las barajas).

## Partidas

Sección de la cabecera («Partidas», `#partidas=1`) con dos clases de partida
sobre la misma mesa de juego (`ModoPartida`):

- **De liga** (`#partidas=liga:<id>`, `viewer/MesaLiga.jsx`): las de la tabla
  `partidas` de Appwrite en las que juegas, en curso. La fila compartida dice
  la facción y banda de cada lado y el punto de inflexión (`turno`), y solo la
  escribe la Function `partidas` (`accionLiga`: aquí `turno` y `cerrar`). Tu
  mesa —operativos y cartas en juego, auxiliares, marcadores, PM y PV— va en
  **tu** fila de `partida_estados` (`<partidaId>_<lado>`), con
  `estadoDeMesa()` / `mesaDeEstado()` y un guardado retrasado (`RETRASO_GUARDADO`)
  para no escribir a cada toque; al salir o cerrar se vacía lo pendiente. La
  fila llega como `{}` al empezar, y entonces se monta la mesa con la facción
  fija de tu lado (`MontarPartida` con `fijo`). El turno lo pueden pasar los
  dos: `rondaDeLiga()` compara con el `turno` recién leído para no sumar dos
  veces, y si el rival va por delante (se relee cada `CADA_CUANTO_LEER`) un
  aviso ofrece preparar tus operativos. «Cerrar partida» manda el resultado,
  con los PV de cada lado sacados de las dos filas de estado y corregibles.
  Desde el diálogo de una partida de la liga, «Abrir mi mesa» lleva aquí.

  **La mesa del rival** se ve en vivo y en solo lectura: su resumen en la
  barra (activados y PV) y la pestaña «Rival» del lateral derecho, que abre
  `CajonRival` con sus operativos, heridas y marcadores, y sus cartas en
  juego. Funciona porque las filas de `partida_estados` las leen los dos
  jugadores y los masters (permisos por fila que pone la Function; la tabla
  no da lectura a nadie más). `suscribirPartida()` (`appwrite.js`) escucha
  por Realtime la fila compartida y las dos de estado; además se relee cada
  `CADA_CUANTO_LEER` por si Realtime se cae. Si al abrir no se ven las dos
  filas, `prepararMesaLiga()` pide a la Function la acción `mesa`, que las
  crea o les arregla los permisos, y se vuelve a leer.
- **Libres**: sin rival registrado, solo en este navegador (`localStorage`,
  `kt-partidas-v1`, `usePartidas()`). «Terminar» la borra.

**Montar** (`viewer/Partidas.jsx`) es elegir tres cosas: *mi baraja de
operadores* —una banda guardada, con sus copias y nombres, o una baraja con
fichas de datos, un operativo de cada—; *qué está en juego* —qué operativos
salen y qué cartas de apoyo van a la mano; por defecto todo salvo el equipo,
que se elige en cada partida (`enJuegoPorDefecto`)—; y las *barajas
auxiliares*, que se consultan en pestañas a los lados. Como los mazos de
impresión, la partida guarda **referencias** (`cartaId`, claves de baraja), y
`resolverPartida()` devuelve aparte los operativos cuya carta ya no existe.

**En la mesa** (`viewer/ModoPartida.jsx`) la mecánica es la del modo partida
de warhost: la carta en el centro escalada al hueco (`CartaEscalada`, que
también usa el cajón lateral al ancho), los marcadores del operativo a su
derecha (debajo en móvil de pie) y abajo **la mano**: un naipe por operativo y
por carta de apoyo, en abanico mientras asome `ASOMA_MINIMO` de cada uno y en
fila deslizable si no. La barra lleva el punto de inflexión, activados, PM y
PV. «Salir» conserva la partida; «Terminar» la borra.

**Los marcadores son datos** (`data/marcadores.js`): cada uno declara su
`tipo` (`exclusivo`, `alternar`, `contador`, `heridas`, `derivado`) y si se
reinicia al empezar un punto de inflexión (`alNuevaRonda`), y el panel pinta
el control que pide el tipo. Añadir uno es añadir una entrada. Herido e
incapacitado son derivados de las heridas contra `stats.her`, no se marcan a
mano. Las fichas propias de la facción salen del bloque `fichas` de su baraja
(`fichasDeFaccion`). Comprobaciones: `node --test src/data/partidas.test.mjs`.

## Actualizaciones y barajas impresas

Las reglas se corrigen, pero el papel que has recortado no. Meses después, el
taco que hay en la caja no dice de qué versión es, y la pregunta práctica no es
«qué ha cambiado» sino **«qué cartas tengo que volver a imprimir»**.

Son dos piezas que se apoyan la una en la otra:

- **El historial** viaja dentro del JSON de la baraja (`version` y `versiones`),
  escrito por `versionar-baraja.mjs` en `app-write` comparando contra git. Cada
  entrada describe el salto a esa fecha y guarda la carta **de antes** entera.
  `data/decks.js` la normaliza con `migrarCarta` como cualquier otra carta,
  porque eso es lo que es y se pinta con el mismo `CartaFace`.
- **El registro** de lo que has impreso es la tabla `printed_decks` de Appwrite,
  una fila por tirada (`data/impresiones.js`). Va en Appwrite y no en
  `localStorage` por lo mismo que los mazos: se consulta desde el móvil que
  tienes al lado de la impresora.

`data/versiones.js` es la lógica sin pantalla. `versionesDesde()` da las entradas
posteriores a una fecha y `cartasAfectadas()` las funde en **una lista de cartas
a reimprimir**: una carta tocada en dos erratas seguidas sale una vez, con la
unión de los campos y con el `anterior` de la **primera**, porque lo que importa
no es cada paso intermedio sino la diferencia entre el papel que tienes y la
carta de ahora.

**Cartas retiradas.** Una actualización puede llevarse una carta por delante, y
entonces lo que hay que hacer no es reimprimirla sino sacarla del taco. Esas
cartas siguen en el JSON con `retirada: "<fecha>"` (no se borran: así la
referencia de un mazo de impresión no queda huérfana y hay algo que enseñar).
`partirRetiradas()` en `data/decks.js` las aparta en `baraja.retiradas`, fuera de
`cartas`, así que **no salen en la tira, ni en el índice, ni en el buscador, ni
en la impresión**: la baraja que se ve es la jugable. Solo aparecen en el diálogo
de actualizaciones, y `cartasAfectadas()` las descuenta de lo pendiente aunque
hubieran cambiado antes.

Ojo con el orden en `partirRetiradas()`: **migra y luego filtra**. `migrarCarta`
da el id por posición cuando la carta no lo trae, así que filtrar primero correría
los ids de todas las cartas que van detrás de una retirada.

`pendientesDeImprimir()` (`data/impresiones.js`) cruza las dos cosas. Parte de la
última tirada **completa** y descuenta lo reimpreso suelto después: si en agosto
solo reimprimiste las cuatro cartas de la errata, esas ya están bien aunque el
resto del mazo siga siendo de junio. Es la diferencia entre un aviso útil y uno
que te manda reimprimir dos veces lo mismo. Por eso el registro guarda una fila
por tirada y no un estado por baraja: se imprimen dos cosas distintas, el mazo
entero y cartas sueltas, y una fila por baraja haría que la segunda pisara a la
primera.

**El resaltado.** `resaltadoDe()` devuelve qué partes difieren y `CartaFace` lo
recibe por su prop opcional `resaltar`. Se pinta con **`outline`**, no con borde
ni fondo: el outline no ocupa sitio, así que la carta resaltada se maqueta
exactamente igual que sin resaltar. Si el resaltado moviera una línea, la
comparación entre las dos cartas dejaría de ser fiable, que es para lo único que
existe. Las filas de armas y acciones se casan **por nombre** y no por posición
—una errata cambia el ATQ de «Colmillos», no lo renombra—; casarlas por posición
marcaría la lista entera en cuanto se recolocara una fila.

La pantalla es `viewer/DialogoVersiones.jsx`, que abre el botón
**Actualizaciones** de la barra (solo si la baraja trae historial, con el número
de cartas pendientes al lado). Primero se elige **desde qué versión** comparar
—la propone el registro, y si no consta se elige a mano—, y debajo salen las
cartas afectadas en pareja. El pie lleva a `AnadirAMazo` con las cartas
pendientes ya marcadas, que es donde acaba el flujo: reimprimirlas.

**Apuntar la impresión.** `window.print()` no dice si se imprimió o si cancelaste
el diálogo del navegador, y un registro que miente es peor que no tenerlo. Por
eso `viewer/ConfirmarImpresion.jsx` pregunta «¿ha salido bien?» al volver, y solo
entonces escribe la fila. Apuntarlo a mano se olvidaría —que es justo por lo que
no sabes qué versión tienes— y apuntarlo al pulsar «Imprimir» registraría
tiradas que no existieron.

## Calibración de impresora

Casi ninguna impresora centra el papel igual por las dos caras, así que los
dorsos caen desplazados respecto a su anverso. Eso **no se puede arreglar desde
el diálogo del navegador**: sus márgenes se aplican a todas las páginas por
igual, y aquí hay que mover solo una de las dos caras. Tampoco vale una
constante en el código: el desvío es de la máquina, y quien imprime puede tener
más de una.

`print/impresoras.js` guarda por eso una lista de **perfiles con nombre** en
`localStorage` (`kt-impresoras-v1`, más `kt-impresora-v1` con el elegido), cada
uno con su desvío `x`/`y` en milímetros y **con el signo en la dirección en la
que hay que devolver el dorso**: si sale 7 mm a la izquierda, `x = 7`. Se topa a
±20 mm —más que eso es un dedazo, no una impresora— y un `localStorage` ilegible
o bloqueado devuelve «sin calibrar» en vez de romper la impresión.

Lo edita `print/CalibracionImpresora.jsx`, que comparten los dos diálogos, y
solo aparece cuando hay una segunda cara que casar: con `incluirDorsos` en el
mazo, con `dobleCara` en los resúmenes. El desvío llega al CSS como
`--desvio-dorso-x/y` (por `variablesFormato()` en las cartas, en línea en
`HojasResumen`) y lo aplican `.pagina-dorso`, `.pagina-ficha-dorso` y
`.hoja-a5-girada`. En esta última el `translate` va **antes** del `rotate(180deg)`
para que los milímetros sean los del papel y no los del marco ya girado, donde
irían al revés.

## Navegación

Dos niveles. **Sin baraja abierta** se está en la portada: los tipos de baraja
como chips y, debajo, las barajas de cada tipo. **Con baraja abierta** se ve el
visor de siempre. Su barra **conserva la fila de secciones** de la portada
(`FilaPrincipal`, exportada de `CabeceraPrincipal.jsx`, con «Barajas» activa y de
vuelta al índice). Debajo, en una fila de segundo nivel (`.barra-baraja`), van
un botón «‹ Barajas» que vuelve al índice, el selector —un popup con el mismo árbol (tipo → baraja) para saltar sin pasar
por la portada— y los filtros por tipo de carta, con un estilo más apagado
(`.chips-filtro`) para que no compitan con las pestañas de sección. Ir a otra sección desde
ahí cierra la baraja. Las barajas de resúmenes son la excepción: abren su propia
pantalla, con la misma fila de secciones encima.

Lo manda el hash (ver `estado-url.js`): `#baraja=…` es el visor, y su ausencia,
la portada, donde `#grupo=equipos` recuerda qué tipo estaba desplegado. Una
baraja que el bucket no tiene devuelve a la portada en vez de abrir otra.

## Comandos

    npm install
    npm run dev
    npm run build     # sitio estático en dist/, base relativa

## Convenciones

- No publiques ni commitees barajas con contenido de Games Workshop precargado en
  una versión distribuible; el contenido es para uso personal del usuario.
