// Visor de barajas de Kill Team.
//
// Las barajas son ficheros JSON del bucket de Appwrite (ver CLAUDE.md); aquí
// solo se miran y se imprimen. Sin baraja abierta se está en la portada, el
// índice de barajas por tipo; con una baraja abierta hay tres estados: la
// rejilla de miniaturas, el detalle de una carta y el diálogo de impresión.

import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

import estilos, { estilosResumen } from "./estilos.js";
import { useAssetUrl, useIconoBarajaUrl } from "./assets.js";
import { TIPOS } from "./data/tipos.js";
import { cargarBarajasRemotas, crearBarajaLocal, resolverMazo } from "./data/decks.js";
import { cartasParaImprimir, refDe, useMazosImpresion } from "./data/mazos-impresion.js";
import { pendientesDeImprimir, useImpresiones } from "./data/impresiones.js";
import { tieneHistorial } from "./data/versiones.js";
import { esResumenes } from "./data/tipos-baraja.js";
import PoliticaPrivacidad from "./viewer/PoliticaPrivacidad.jsx";
import { actualizarBanda, crearBanda, completeVerification, getSessionUser, listarBandas, login, loginWithGoogle, logout, register, requestAccessReview, sendVerification, userAvatarUrl } from "./appwrite.js";
import { getFormato, STORAGE_KEY_FORMATO } from "./print/formatos.js";
import {
  desvioDe,
  guardarImpresoraActiva,
  guardarImpresoras,
  leerImpresoraActiva,
  leerImpresoras,
} from "./print/impresoras.js";
import { escribirHash, leerHash } from "./estado-url.js";
import HojasImpresion from "./print/HojasImpresion.jsx";
import HojasResumen from "./print/HojasResumen.jsx";
import HojasMiniaturas from "./print/HojasMiniaturas.jsx";
import HojasCenitales from "./print/HojasCenitales.jsx";
import DialogoImpresion from "./print/DialogoImpresion.jsx";
import DialogoImpresionResumen from "./print/DialogoImpresionResumen.jsx";
import DialogoImprimirMiniaturas from "./viewer/DialogoImprimirMiniaturas.jsx";
import DialogoFichasCenitales from "./viewer/DialogoFichasCenitales.jsx";
import { normalizarBanda } from "./data/bandas.js";
import VisorResumenes from "./viewer/VisorResumenes.jsx";
import HojaAmpliada from "./viewer/HojaAmpliada.jsx";
import FichasAmpliadas from "./viewer/FichasAmpliadas.jsx";
import BarraSuperior from "./viewer/BarraSuperior.jsx";
import MiniCarta from "./viewer/MiniCarta.jsx";
import DetalleCarta from "./viewer/DetalleCarta.jsx";
import Indice from "./viewer/Indice.jsx";
import Portada from "./viewer/Portada.jsx";
import MazosImpresion from "./viewer/MazosImpresion.jsx";
import MisEquipos from "./viewer/MisEquipos.jsx";
import Partidas from "./viewer/Partidas.jsx";
import Liga from "./viewer/Liga.jsx";
import { usePartidas } from "./data/partidas.js";
import AnadirAMazo from "./viewer/AnadirAMazo.jsx";
import DialogoVersiones from "./viewer/DialogoVersiones.jsx";
import ConfirmarImpresion from "./viewer/ConfirmarImpresion.jsx";
import useDock from "./viewer/useDock.js";
import useNarrador from "./viewer/narracion.js";

// Envuelve un cambio de estado en una transición de vista, para que la
// miniatura se convierta en la carta grande en lugar de aparecer un modal.
//
// Sus promesas se ignoran a conciencia: si el usuario encadena saltos, el
// navegador aborta la transición en curso y la rechaza. Es lo esperable, no un
// error, pero sin capturarla acaba en la consola como excepción sin gestionar.
//
// `clases` se ponen en <html> mientras dura la transición: es lo que deja a
// los estilos elegir la coreografía (entrar en una baraja, volver, cambiar) y
// dar nombre de transición al icono y al nombre de la baraja solo entonces.
// Fuera de ella esos nombres no pueden estar puestos: un elemento con nombre
// se pinta por encima de todo durante la transición, y el icono de la barra
// asomaría sobre el fondo oscuro del detalle cada vez que se abre una carta.
function conTransicion(fn, clases = []) {
  if (!document.startViewTransition) return fn();
  const raiz = document.documentElement;
  raiz.classList.add(...clases);
  const t = document.startViewTransition(() => flushSync(fn));
  const callar = () => {};
  const limpiar = () => raiz.classList.remove(...clases);
  t.ready.catch(callar);
  t.finished.then(limpiar, limpiar);
  t.updateCallbackDone.catch(callar);
}

// Una sola referencia para "esta baraja no tiene cartas": un [] nuevo en cada
// render volvería a disparar los useMemo y useEffect que dependen de `cartas`.
const VACIO = [];

// Centra una carta en la tira desplazando **solo la tira**.
//
// Con scrollIntoView no vale: desplaza todos los ancestros desplazables, la
// página incluida. Al abrir un enlace directo a una carta (#carta=c7) eso movía
// el documento entero y dejaba la barra superior fuera de la pantalla, que en
// móvil es donde más se nota. Aquí se calcula el desplazamiento a mano y se
// aplica al contenedor, así que la página no se entera.
function centrarEnLaTira(tira, id) {
  const el = tira && tira.querySelector('[data-id="' + id + '"]');
  if (!el) return;
  // offsetLeft es la posición de maquetación dentro de la tira (que es
  // position:relative), sin contar la escala que le pone el dock.
  const destino = el.offsetLeft - (tira.clientWidth - el.offsetWidth) / 2;
  tira.scrollTo({ left: destino, behavior: "smooth" });
}

export default function VisorCartasKT() {
  // El estado de navegación arranca de la URL (ver estado-url.js)
  const [inicial] = useState(leerHash);
  // Sin baraja (null) se está en la portada; `grupo` es el tipo de baraja que
  // la portada tiene desplegado, y solo importa mientras se está en ella.
  const [mazoActivo, setMazoActivo] = useState(inicial.baraja);
  // La última baraja abierta: al volver a la portada su tarjeta es el destino
  // del icono que vuela desde la barra, y se destaca para no perder el sitio.
  const [ultimaBaraja, setUltimaBaraja] = useState(inicial.baraja);
  const [grupo, setGrupo] = useState(inicial.grupo);
  // Lista de tipos elegidos; vacía = se ven todos
  const [filtro, setFiltro] = useState(inicial.tipos);
  // Guardamos las cartas *excluidas*: así una baraja recién abierta entra
  // entera en la impresión, que es lo que se quiere casi siempre.
  const [excluidas, setExcluidas] = useState([]);
  const [detalleId, setDetalleId] = useState(null);
  const [transicionId, setTransicionId] = useState(null);
  const [dialogo, setDialogo] = useState(false);
  const [indice, setIndice] = useState(false);
  // Ampliaciones: la hoja de resumen que se está leyendo (por id) y si están
  // abiertas las fichas. No van a la URL: son una lupa sobre lo que ya hay en
  // pantalla, no un sitio al que volver.
  const [hojaAmpliada, setHojaAmpliada] = useState(null);
  const [verFichas, setVerFichas] = useState(false);
  const [verEquipos, setVerEquipos] = useState(inicial.equipos);
  // Sección de partidas: "1" la lista, "nueva" el montaje, o el id de una partida.
  const [verPartidas, setVerPartidas] = useState(inicial.partidas);
  // Liga: la pestaña abierta (calendario, clasificación, torneo:<id>…), o null.
  const [verLiga, setVerLiga] = useState(inicial.liga);
  const partidas = usePartidas();
  // Miniaturas de papel: si está abierto el diálogo, y la plancha ya resuelta
  // (qué unidades y con qué foto) que hay que imprimir. Mientras haya una
  // plancha resuelta, la hoja de impresión es la de miniaturas y no la del
  // mazo: las dos comparten el mismo `.hoja-impresion` y no tiene sentido
  // imprimir la baraja entera al pedir solo las miniaturas.
  const [verMiniaturas, setVerMiniaturas] = useState(false);
  const [planchaMiniaturas, setPlanchaMiniaturas] = useState(null);
  // Fichas cenitales: lo mismo que las miniaturas, con su propio diálogo y su
  // plancha (ver viewer/DialogoFichasCenitales.jsx).
  const [verCenitales, setVerCenitales] = useState(false);
  const [planchaCenitales, setPlanchaCenitales] = useState(null);
  // Bandas del usuario sobre la baraja abierta (botones de la barra) y la que
  // está abierta en el diálogo; null en el diálogo es «Crear banda».
  const [bandasMazo, setBandasMazo] = useState([]);
  const [bandaCenital, setBandaCenital] = useState(null);
  // Mazos de impresión: `mazoImpresion` es la pantalla ("1" = la lista, o el id
  // de uno abierto) y `aMazo` las referencias que espera el popup de añadir.
  const [mazoImpresion, setMazoImpresion] = useState(inicial.imprimir);
  const [aMazo, setAMazo] = useState(null);
  // Versiones: si está abierto el comparador de erratas, y la tirada que espera
  // confirmación después de `window.print()` (ver viewer/ConfirmarImpresion.jsx).
  // Tampoco van a la URL: son pasos de un momento, no sitios.
  const [verVersiones, setVerVersiones] = useState(false);
  const [porConfirmar, setPorConfirmar] = useState(null);
  // Carta a la que hay que saltar desde el índice o el buscador; se resuelve en
  // un efecto porque puede exigir quitar antes el filtro y esperar al repintado.
  const [aCentrar, setACentrar] = useState(inicial.carta);
  const [narrando, setNarrando] = useState(false);
  const [incluirDorsos, setIncluirDorsos] = useState(true);
  const [incluirFichas, setIncluirFichas] = useState(false);
  // Solo para resúmenes: gira las páginas pares para la segunda pasada de una
  // impresión a doble cara (ver print/HojasResumen.jsx).
  const [dobleCara, setDobleCara] = useState(false);
  const [usuario, setUsuario] = useState(null);
  const [barajas, setBarajas] = useState([]);
  const [barajasLocales, setBarajasLocales] = useState([]);
  const [estadoCarga, setEstadoCarga] = useState("sesion");
  const [errorCarga, setErrorCarga] = useState("");
  const [infoAcceso, setInfoAcceso] = useState("");
  // Calibración de impresora: perfiles con nombre y desvío del dorso, guardados
  // en este navegador. Es de la máquina, no de la baraja, así que sobrevive a
  // cambiar de mazo y a recargar.
  const [impresoras, setImpresoras] = useState(leerImpresoras);
  const [impresoraId, setImpresoraId] = useState(leerImpresoraActiva);
  const [formatoId, setFormatoId] = useState(() => {
    try {
      return getFormato(localStorage.getItem(STORAGE_KEY_FORMATO)).id;
    } catch (e) {
      return getFormato().id;
    }
  });

  useEffect(() => {
    let cancelado = false;
    const errorOAuth = procesarErrorOAuthPendiente();
    if (errorOAuth) setErrorCarga(errorOAuth);
    procesarVerificacionPendiente()
      .catch((error) => {
        if (!cancelado) setErrorCarga(error.message || "No se pudo completar la verificación.");
      })
      .then(() => getSessionUser())
      .then((user) => {
      if (cancelado) return;
      setUsuario(user);
      setEstadoCarga(estadoParaUsuario(user));
      })
      .catch((error) => {
        if (cancelado) return;
        setErrorCarga(error.message || "No se pudo comprobar la sesión.");
        setEstadoCarga("error");
      });
    return () => { cancelado = true; };
  }, []);

  useEffect(() => {
    const alArrastrar = (event) => {
      if ([...event.dataTransfer.types].includes("Files")) event.preventDefault();
    };
    const alSoltar = async (event) => {
      const file = [...event.dataTransfer.files].find((f) => f.name.toLowerCase().endsWith(".json"));
      if (!file) return;

      event.preventDefault();
      setErrorCarga("");
      try {
        const data = JSON.parse(await file.text());
        const baraja = crearBarajaLocal(data, file.name);
        setBarajasLocales((actuales) => [baraja, ...actuales.filter((b) => b.clave !== baraja.clave)]);
        setEstadoCarga("listo");
        setUsuario((u) => u || null);
        cambiarMazo(baraja.clave);
      } catch (error) {
        setErrorCarga(error.message || "No se pudo leer la baraja local.");
        if (estadoCarga !== "listo") setEstadoCarga("error");
      }
    };

    window.addEventListener("dragover", alArrastrar);
    window.addEventListener("drop", alSoltar);
    return () => {
      window.removeEventListener("dragover", alArrastrar);
      window.removeEventListener("drop", alSoltar);
    };
  }, [estadoCarga]);

  useEffect(() => {
    if (!usuario || estadoParaUsuario(usuario) !== "cargando") return;
    let cancelado = false;
    setEstadoCarga("cargando");
    setErrorCarga("");
    cargarBarajasRemotas()
      .then((remotas) => {
        if (cancelado) return;
        setBarajas(remotas);
        setEstadoCarga("listo");
        // Una baraja que la URL pide y el bucket no tiene devuelve a la
        // portada, que es donde se ve lo que sí hay.
        if (mazoActivo && !remotas.some((b) => b.clave === mazoActivo)) {
          setMazoActivo(null);
        }
      })
      .catch((error) => {
        if (cancelado) return;
        setErrorCarga(error.message || "No se pudieron cargar las barajas.");
        setEstadoCarga("error");
      });
    return () => { cancelado = true; };
    // Solo se recarga al cambiar la sesión; cambiar de baraja no debe pedir el catálogo de nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario]);

  // null = portada. El resto del componente sigue funcionando con una baraja
  // vacía, para no tener que colgar los hooks de que haya mazo o no.
  const todasBarajas = useMemo(() => [...barajasLocales, ...barajas], [barajasLocales, barajas]);
  const mazo = useMemo(() => resolverMazo(todasBarajas, mazoActivo), [todasBarajas, mazoActivo]);
  const cartas = mazo ? mazo.cartas : VACIO;
  const hojas = (mazo && mazo.hojas) || VACIO;
  const nombreMazo = mazo ? mazo.nombre : "";
  // Dos iconos y no uno: el dorso de las cartas y las hojas de impresión usan
  // el de la baraja tal cual —sin icono, no pintan ninguno—, mientras que el
  // selector de la barra, como la portada, cae en el icono por defecto.
  const iconoMazoUrl = useAssetUrl(mazo ? mazo.icono : "");
  const iconoSelector = useIconoBarajaUrl(mazo ? mazo.icono : "");
  const formato = getFormato(formatoId);
  // Las fichas son de la baraja, no de la tirada: se miran en pantalla aunque
  // no se vayan a imprimir, y por eso no dependen de `incluirFichas`.
  const fichas = mazo && mazo.fichas && mazo.fichas.lista && mazo.fichas.lista.length ? mazo.fichas : null;
  // Unidades con al menos una foto de miniatura, para el botón "Miniaturas" de
  // la barra y el diálogo de impresión (ver viewer/DialogoImprimirMiniaturas.jsx).
  const cartasConMiniaturas = useMemo(
    () => cartas.filter((c) => c.miniaturas && c.miniaturas.length),
    [cartas]
  );

  const hayOperativos = useMemo(() => cartas.some((c) => c.tipo === "datacard"), [cartas]);

  // Las bandas guardadas de esta baraja. Se piden al abrirla (y no una vez por
  // sesión) para recoger lo cambiado desde «Mis operadores». Sin red se queda
  // en lista vacía: «Crear banda» sigue funcionando y no estorba al visor.
  const userIdBandas = usuario?.$id;
  useEffect(() => {
    setBandasMazo([]);
    if (!userIdBandas || !mazoActivo || !hayOperativos) return;
    let cancelado = false;
    listarBandas(userIdBandas)
      .then((rows) => {
        if (!cancelado) setBandasMazo(rows.map(normalizarBanda).filter((b) => b.faccion === mazoActivo));
      })
      .catch(() => {});
    return () => { cancelado = true; };
  }, [userIdBandas, mazoActivo, hayOperativos]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FORMATO, formatoId);
    } catch (e) { /* almacenamiento no disponible */ }
  }, [formatoId]);

  useEffect(() => { guardarImpresoras(impresoras); }, [impresoras]);
  useEffect(() => { guardarImpresoraActiva(impresoraId); }, [impresoraId]);
  const desvio = desvioDe(impresoras, impresoraId);

  // Mazos de impresión del usuario (en Appwrite, ver data/mazos-impresion.js)
  const mazosImpresion = useMazosImpresion(usuario);

  // Registro de barajas impresas y, con él, qué cartas de la baraja abierta se
  // han quedado desactualizadas en el papel (ver data/impresiones.js). Solo
  // tiene sentido en barajas con historial de erratas; en las demás, `null`.
  const registro = useImpresiones(usuario);
  const hayVersiones = tieneHistorial(mazo);
  const pendientes = useMemo(
    () => (hayVersiones ? pendientesDeImprimir(mazo, registro.impresiones) : null),
    [hayVersiones, mazo, registro.impresiones]
  );
  const mazoImpresionAbierto = mazosImpresion.mazos.find((m) => m.id === mazoImpresion) || null;
  // Las cartas del mazo abierto, ya resueltas contra las barajas cargadas. Se
  // recalculan con las barajas porque una carta corregida en su JSON tiene que
  // salir corregida aquí: el mazo guarda referencias, no copias.
  const cartasImpresion = useMemo(
    () => (mazoImpresionAbierto ? cartasParaImprimir(mazoImpresionAbierto.refs, todasBarajas) : VACIO),
    [mazoImpresionAbierto, todasBarajas]
  );
  // Contra `excluidas` y no contra estaSeleccionada(), que se declara más
  // abajo: las cartas de un mazo de impresión llevan por id su referencia
  // entera ("faccion:x|c3"), así que comparten registro de exclusiones con las
  // de las barajas sin poder chocar con ellas.
  const seleccionImpresion = cartasImpresion.filter((c) => !excluidas.includes(c.id));

  const abrirMazos = (id = "1") => {
    setMazoImpresion(id);
    setDialogo(false);
    setDetalleId(null);
    setNarrando(false);
  };

  // Añadir cartas a un mazo: el popup recibe ya las referencias, que es lo
  // único que el mazo guarda. Desde el detalle es una; desde el diálogo de
  // imprimir, todas las marcadas.
  const abrirAMazo = (ids) =>
    setAMazo(ids.map((id) => refDe(mazoActivo, id)));

  // Imprimir y, cuando el diálogo del navegador se cierra, preguntar si ha
  // salido bien para apuntarlo. `window.print()` bloquea hasta entonces, pero no
  // dice si se imprimió o se canceló: eso solo lo sabe quien mira la bandeja.
  const imprimirBaraja = () => {
    window.print();
    if (!mazo) return;
    setPorConfirmar({
      baraja: mazo.clave,
      nombre: mazo.nombre,
      version: mazo.version || "",
      cartas: seleccionadas.map((c) => c.id),
      completa: seleccionadas.length === cartas.length,
    });
  };

  // Cambiar de baraja reinicia lo que es propio de una baraja. Va aquí y no en
  // un efecto sobre mazoActivo porque, como efecto, se dispararía también
  // cuando la baraja llega desde la URL y borraría el filtro de esa misma URL.
  const cambiarMazo = (clave) => {
    if (clave === mazoActivo) return;
    setMazoActivo(clave);
    setExcluidas([]);
    setFiltro([]);
    setDetalleId(null);
    setIndice(false);
    setNarrando(false);
    setHojaAmpliada(null);
    setVerFichas(false);
    setVerMiniaturas(false);
    setPlanchaMiniaturas(null);
    setVerCenitales(false);
    setPlanchaCenitales(null);
    setBandaCenital(null);
  };

  // Volver a la portada es cambiar de baraja a "ninguna", más cerrar el diálogo
  // de impresión: es lo único que puede seguir abierto por delante de la barra.
  const volverAInicio = () => {
    conTransicion(() => {
      cambiarMazo(null);
      setDialogo(false);
    }, ["vt-baraja", "vt-salir"]);
  };

  // Abrir una baraja desde la portada: su tarjeta tiene que llevar la marca de
  // «última» ANTES de la transición, porque la foto de partida se toma al
  // llamar a startViewTransition y de ahí sale el icono que vuela a la barra.
  const entrarEnBaraja = (clave) => {
    flushSync(() => setUltimaBaraja(clave));
    conTransicion(() => cambiarMazo(clave), ["vt-baraja", "vt-entrar"]);
  };

  // Saltar a otra baraja desde el selector de la barra.
  const saltarABaraja = (clave) => {
    if (clave === null) return volverAInicio();
    if (clave === mazoActivo) return;
    conTransicion(() => {
      setUltimaBaraja(clave);
      cambiarMazo(clave);
    }, ["vt-baraja", "vt-cambiar"]);
  };

  const iniciarSesion = async (email, password) => {
    setEstadoCarga("sesion");
    setErrorCarga("");
    try {
      const user = await login(email, password);
      setUsuario(user);
      setEstadoCarga(estadoParaUsuario(user));
    } catch (error) {
      setErrorCarga(error.message || "No se pudo iniciar sesión.");
      setEstadoCarga("login");
    }
  };

  const registrarUsuario = async (email, password, name) => {
    setEstadoCarga("sesion");
    setErrorCarga("");
    try {
      const user = await register(email, password, name);
      setUsuario(user);
      setInfoAcceso("Te hemos enviado un email de verificación.");
      setEstadoCarga("no-verificado");
    } catch (error) {
      setErrorCarga(error.message || "No se pudo crear la cuenta.");
      setEstadoCarga("login");
    }
  };

  const reenviarVerificacion = async () => {
    setErrorCarga("");
    try {
      await sendVerification();
      setInfoAcceso("Email de verificación reenviado.");
    } catch (error) {
      setErrorCarga(error.message || "No se pudo reenviar el email de verificación.");
    }
  };

  const solicitarRevision = async () => {
    setErrorCarga("");
    try {
      const respuesta = await requestAccessReview(usuario.$id);
      if (respuesta.rateLimited && respuesta.nextAllowedAt) {
        setInfoAcceso(`Ya hay una solicitud reciente. Podrás reenviarla después de ${new Date(respuesta.nextAllowedAt).toLocaleString()}.`);
      } else {
        setInfoAcceso("Solicitud de revisión enviada al administrador.");
      }
    } catch (error) {
      setErrorCarga(error.message || "No se pudo solicitar la revisión.");
    }
  };

  const cerrarSesion = async () => {
    await logout();
    setVerEquipos(false);
    setUsuario(null);
    setBarajas([]);
    setEstadoCarga("login");
    setMazoActivo(null);
  };

  const reintentarCarga = async () => {
    if (usuario) {
      setUsuario({ ...usuario });
      return;
    }

    setEstadoCarga("sesion");
    setErrorCarga("");
    try {
      const user = await getSessionUser();
      setUsuario(user);
      setEstadoCarga(estadoParaUsuario(user));
    } catch (error) {
      setErrorCarga(error.message || "No se pudo comprobar la sesión.");
      setEstadoCarga("error");
    }
  };

  // Reflejar el estado en la URL
  useEffect(() => {
    escribirHash({ liga: verLiga, partidas: verPartidas, equipos: verEquipos, imprimir: mazoImpresion, baraja: mazoActivo, grupo, tipos: filtro, carta: detalleId });
  }, [verLiga, verPartidas, verEquipos, mazoImpresion, mazoActivo, grupo, filtro, detalleId]);

  // Y al revés: alguien pega una URL o usa atrás/adelante
  useEffect(() => {
    const alCambiarHash = () => {
      const h = leerHash();
      setVerLiga(h.liga);
      setVerPartidas(h.partidas);
      setVerEquipos(h.equipos);
      setMazoImpresion(h.imprimir);
      if (h.baraja !== mazoActivo) {
        setMazoActivo(h.baraja);
        setExcluidas([]);
      }
      setGrupo(h.grupo);
      setFiltro(h.tipos);
      if (h.carta) setACentrar(h.carta);
      else {
        setDetalleId(null);
        setNarrando(false);
      }
    };
    window.addEventListener("hashchange", alCambiarHash);
    return () => window.removeEventListener("hashchange", alCambiarHash);
  }, [mazoActivo]);

  // Tipos presentes en esta baraja, en el orden canónico y con su recuento
  const tipos = useMemo(() => {
    const cuenta = cartas.reduce((acc, c) => ({ ...acc, [c.tipo]: (acc[c.tipo] || 0) + 1 }), {});
    return TIPOS.filter((t) => cuenta[t.id]).map((t) => ({ id: t.id, n: cuenta[t.id] }));
  }, [cartas]);

  // Un tipo que esta baraja no tiene no pinta chip, así que un filtro sobre él
  // dejaría la tira vacía sin nada visible que lo explique ni que lo deshaga.
  // Puede llegar de una URL escrita a mano o de un enlace a otra baraja.
  // Depende también del filtro, no solo de la baraja: cambiar el hash de una
  // página ya cargada no la recarga, solo dispara hashchange, así que el tipo
  // fantasma llegaría sin que la baraja se hubiera movido.
  useEffect(() => {
    const presentes = new Set(cartas.map((c) => c.tipo));
    const podado = filtro.filter((t) => presentes.has(t));
    if (podado.length !== filtro.length) setFiltro(podado);
  }, [cartas, filtro]);

  const visibles = filtro.length ? cartas.filter((c) => filtro.includes(c.tipo)) : cartas;
  const estaSeleccionada = (id) => !excluidas.includes(id);
  const seleccionadas = cartas.filter((c) => estaSeleccionada(c.id));

  const alternar = (id) =>
    setExcluidas((ex) => (ex.includes(id) ? ex.filter((x) => x !== id) : [...ex, id]));

  const idsVisibles = visibles.map((c) => c.id);

  // Qué entra en la impresión se decide en el diálogo, sobre la baraja entera.
  const marcarTodo = () => setExcluidas([]);
  // Cartas y hojas de resumen comparten el registro de exclusiones: sus ids no
  // colisionan ("c0" frente a "h0") y una baraja nunca trae de los dos tipos.
  const desmarcarTodo = () => setExcluidas([...cartas, ...hojas].map((x) => x.id));
  const invertirTodo = () => setExcluidas(cartas.filter((c) => estaSeleccionada(c.id)).map((c) => c.id));
  const invertirHojas = () => setExcluidas(hojas.filter((h) => estaSeleccionada(h.id)).map((h) => h.id));

  const abrirDetalle = (id) => {
    flushSync(() => setTransicionId(id));
    conTransicion(() => setDetalleId(id));
  };
  const cerrarDetalle = () => {
    setNarrando(false);
    conTransicion(() => setDetalleId(null));
  };

  // Navegar entre cartas recorre lo visible, que es lo que el usuario ve
  const irRelativo = (paso) => {
    const i = idsVisibles.indexOf(detalleId);
    if (i === -1) return;
    const destino = idsVisibles[(i + paso + idsVisibles.length) % idsVisibles.length];
    // Sin transición de vista: el detalle ya está abierto y solo cambia de
    // carta. Ambos estados van en el mismo commit para que nunca haya dos
    // elementos reclamando el mismo view-transition-name.
    setTransicionId(destino);
    setDetalleId(destino);
  };

  const detalle = detalleId ? cartas.find((c) => c.id === detalleId) : null;

  // La narración va sola de carta en carta, pero no da la vuelta a la baraja
  // como hacen las flechas: al llegar a la última, se calla.
  const narrarSiguiente = () => {
    const i = idsVisibles.indexOf(detalleId);
    if (i === -1 || i === idsVisibles.length - 1) {
      setNarrando(false);
      return;
    }
    setTransicionId(idsVisibles[i + 1]);
    setDetalleId(idsVisibles[i + 1]);
  };
  useNarrador({ carta: detalle, activo: narrando, onFin: narrarSiguiente });

  // El dock remide la tira cuando cambian las cartas que hay en ella
  const tiraRef = useRef(null);
  useDock(tiraRef, [mazoActivo, filtro.join(","), indice]);

  // Saltar a una carta concreta. Si el filtro la escondía, se añade su tipo a
  // lo filtrado en vez de borrarlo todo: así no se pierde lo que ya tenías.
  const irACarta = (id) => {
    const c = cartas.find((x) => x.id === id);
    if (c && filtro.length && !filtro.includes(c.tipo)) setFiltro((f) => [...f, c.tipo]);
    setACentrar(id);
  };

  useEffect(() => {
    if (!aCentrar) return;
    // La carta puede venir de una URL que ya no corresponde a esta baraja
    if (!cartas.some((c) => c.id === aCentrar)) {
      setACentrar(null);
      return;
    }
    centrarEnLaTira(tiraRef.current, aCentrar);
    // Si el detalle ya está abierto solo cambiamos de carta: una transición de
    // vista aquí no tendría de dónde crecer y chocaría con la que ya hay.
    if (detalleId) {
      setTransicionId(aCentrar);
      setDetalleId(aCentrar);
    } else {
      abrirDetalle(aCentrar);
    }
    setACentrar(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aCentrar]);

  if (estadoCarga === "sesion" || estadoCarga === "cargando") {
    return <PantallaEstado cargando texto={estadoCarga === "sesion" ? "Comprobando sesión…" : "Cargando barajas…"} />;
  }

  if (estadoCarga === "login") {
    return <LoginAppwrite error={errorCarga} onLogin={iniciarSesion} onGoogleLogin={loginWithGoogle} onRegister={registrarUsuario} />;
  }

  if (estadoCarga === "no-verificado") {
    return (
      <PantallaEstado
        texto="Confirma tu correo para terminar el registro"
        detalle={infoAcceso || "Te hemos enviado un email de verificación. Appwrite necesita confirmar que la dirección existe y que eres tú quien ha creado la cuenta antes de pedir acceso a las barajas."}
        ayuda="Abre el enlace del correo y vuelve a esta página. Cuando la verificación se complete, tu cuenta pasará a revisión manual. Si no encuentras el mensaje, revisa spam o promociones y usa el botón para reenviarlo."
        accion="Reenviar email de verificación"
        onAccion={reenviarVerificacion}
        accionSecundaria="Cerrar sesión"
        onAccionSecundaria={cerrarSesion}
        error={errorCarga}
      />
    );
  }

  if (estadoCarga === "pendiente") {
    return (
      <PantallaEstado
        texto="Cuenta pendiente de autorización"
        detalle={infoAcceso || "Tu correo ya está verificado, pero esta aplicación no da acceso automáticamente. Las barajas y los assets están protegidos en Appwrite y solo se cargan para cuentas aceptadas."}
        ayuda="Un administrador revisará la solicitud y añadirá la etiqueta aceptado a tu usuario si procede. Cuando eso ocurra, podrás entrar sin crear otra cuenta; basta con volver a iniciar sesión o recargar la página. Puedes reenviar la petición si crees que no llegó el aviso."
        accion="Reenviar petición de autorización"
        onAccion={solicitarRevision}
        accionSecundaria="Cerrar sesión"
        onAccionSecundaria={cerrarSesion}
        error={errorCarga}
      />
    );
  }

  if (estadoCarga === "error") {
    return <PantallaEstado texto={errorCarga} accion="Reintentar" onAccion={reintentarCarga} />;
  }

  if (verLiga) {
    return (
      <>
        <style>{estilos}</style>
        <Liga
          key={usuario.$id}
          usuario={usuario}
          barajas={todasBarajas}
          vista={verLiga}
          onVista={setVerLiga}
          onBarajas={() => setVerLiga(null)}
          onOperadores={() => { setVerLiga(null); setVerEquipos(true); }}
          onPartidas={() => { setVerLiga(null); setVerPartidas("1"); }}
          onMazosImpresion={() => { setVerLiga(null); abrirMazos(); }}
          mazosImpresion={mazosImpresion.mazos.length}
          avatarUrl={userAvatarUrl(usuario)}
          onLogout={cerrarSesion}
        />
      </>
    );
  }

  if (verPartidas) {
    return (
      <>
        <style>{estilos}</style>
        <Partidas
          key={usuario.$id}
          usuario={usuario}
          barajas={todasBarajas}
          partidas={partidas}
          partidaId={verPartidas}
          onPartida={setVerPartidas}
          onBarajas={() => setVerPartidas(null)}
          onOperadores={() => { setVerPartidas(null); setVerEquipos(true); }}
          onMazosImpresion={() => { setVerPartidas(null); abrirMazos(); }}
          mazosImpresion={mazosImpresion.mazos.length}
          avatarUrl={userAvatarUrl(usuario)}
          onLogout={cerrarSesion}
        />
      </>
    );
  }

  if (verEquipos) {
    return (
      <>
        <style>{estilos}</style>
        <MisEquipos
          key={usuario.$id}
          usuario={usuario}
          barajas={todasBarajas}
          avatarUrl={userAvatarUrl(usuario)}
          onLogout={cerrarSesion}
          onInicio={() => setVerEquipos(false)}
          onPartidas={() => { setVerEquipos(false); setVerPartidas("1"); }}
          onMazosImpresion={() => { setVerEquipos(false); abrirMazos(); }}
          mazosImpresion={mazosImpresion.mazos.length}
        />
      </>
    );
  }

  // Los mazos de impresión son su propia pantalla: no son una baraja del
  // bucket, son una lista del usuario, y se imprimen con el diálogo de siempre.
  if (mazoImpresion) {
    return (
      <>
        <style>{estilos}</style>
        <MazosImpresion
          mazos={mazosImpresion.mazos}
          mazoId={mazoImpresionAbierto ? mazoImpresionAbierto.id : ""}
          onMazo={setMazoImpresion}
          barajas={todasBarajas}
          estado={mazosImpresion.estado}
          error={mazosImpresion.error}
          onCrear={(nombre) => mazosImpresion.crear(nombre).then((m) => m && setMazoImpresion(m.id))}
          onRenombrar={(id, nombre) => mazosImpresion.guardar(id, { nombre })}
          onBorrar={(id) => mazosImpresion.borrar(id).then(() => setMazoImpresion("1"))}
          onQuitar={mazosImpresion.quitar}
          onImprimir={() => setDialogo(true)}
          onInicio={() => setMazoImpresion(null)}
          onIrABaraja={(clave, cartaId) => {
            setMazoImpresion(null);
            cambiarMazo(clave);
            setACentrar(cartaId);
          }}
          usuario={usuario}
          avatarUrl={userAvatarUrl(usuario)}
          onLogout={cerrarSesion}
        />
        {dialogo && (
          <DialogoImpresion
            formato={formato}
            onFormato={setFormatoId}
            incluirDorsos={incluirDorsos}
            onDorsos={setIncluirDorsos}
            fichas={null}
            incluirFichas={false}
            onFichas={() => {}}
            impresoras={impresoras}
            impresoraId={impresoraId}
            onImpresora={setImpresoraId}
            onImpresoras={setImpresoras}
            cartas={cartasImpresion}
            estaSeleccionada={estaSeleccionada}
            onAlternar={alternar}
            onTodas={() => setExcluidas((ex) => ex.filter((id) => !cartasImpresion.some((c) => c.id === id)))}
            onNinguna={() => setExcluidas((ex) => [...ex, ...seleccionImpresion.map((c) => c.id)])}
            onInvertir={() =>
              setExcluidas((ex) => [
                ...ex.filter((id) => !cartasImpresion.some((c) => c.id === id)),
                ...seleccionImpresion.map((c) => c.id),
              ])
            }
            seleccionadas={seleccionImpresion}
            total={cartasImpresion.length}
            hayFiltro={false}
            onCerrar={() => setDialogo(false)}
            onImprimir={() => window.print()}
          />
        )}
        <HojasImpresion
          cartas={seleccionImpresion}
          formato={formato}
          incluirDorsos={incluirDorsos}
          nombreMazo={mazoImpresionAbierto ? mazoImpresionAbierto.nombre : ""}
          icono={null}
          fichas={null}
          incluirFichas={false}
          desvio={desvio}
        />
      </>
    );
  }

  // Sin baraja abierta no hay visor que pintar: se está en el índice.
  if (!mazo) {
    return (
      <>
        <style>{estilos}</style>
        <Portada
          barajas={todasBarajas}
          grupo={grupo}
          onGrupo={setGrupo}
          onBaraja={entrarEnBaraja}
          ultima={ultimaBaraja}
          onMazosImpresion={() => abrirMazos()}
          onMisEquipos={() => setVerEquipos(true)}
          onPartidas={() => setVerPartidas("1")}
          mazosImpresion={mazosImpresion.mazos.length}
          usuario={usuario}
          avatarUrl={userAvatarUrl(usuario)}
          onLogout={cerrarSesion}
        />
      </>
    );
  }

  // Una baraja de resúmenes no tiene mazo que hojear: su pantalla es la
  // previsualización de las hojas y el botón de imprimir.
  if (esResumenes(mazo.tipo)) {
    return (
      <>
        <style>{estilos}</style>
        <style>{estilosResumen}</style>
        <VisorResumenes
          hojas={hojas}
          nombreMazo={nombreMazo}
          seleccionadas={hojas.filter((h) => estaSeleccionada(h.id)).map((h) => h.id)}
          onAlternar={alternar}
          onTodas={marcarTodo}
          onNinguna={desmarcarTodo}
          onImprimir={() => setDialogo(true)}
          onAmpliar={setHojaAmpliada}
          hayFichas={!!fichas}
          onFichas={() => setVerFichas(true)}
          onInicio={volverAInicio}
          onOperadores={() => { volverAInicio(); setVerEquipos(true); }}
          onPartidas={() => { volverAInicio(); setVerPartidas("1"); }}
          onMazosImpresion={() => { volverAInicio(); abrirMazos(); }}
          mazosImpresion={mazosImpresion.mazos.length}
          usuario={usuario}
          avatarUrl={userAvatarUrl(usuario)}
          onLogout={cerrarSesion}
        />
        {hojaAmpliada && hojas.some((h) => h.id === hojaAmpliada) && (
          <HojaAmpliada
            hoja={hojas.find((h) => h.id === hojaAmpliada)}
            onCerrar={() => setHojaAmpliada(null)}
          />
        )}
        {verFichas && fichas && (
          <FichasAmpliadas fichas={fichas} nombreMazo={nombreMazo} onCerrar={() => setVerFichas(false)} />
        )}
        {dialogo && (
          <DialogoImpresionResumen
            dobleCara={dobleCara}
            onDobleCara={setDobleCara}
            impresoras={impresoras}
            impresoraId={impresoraId}
            onImpresora={setImpresoraId}
            onImpresoras={setImpresoras}
            hojas={hojas}
            estaSeleccionada={estaSeleccionada}
            onAlternar={alternar}
            onTodas={marcarTodo}
            onNinguna={desmarcarTodo}
            onInvertir={invertirHojas}
            onCerrar={() => setDialogo(false)}
            onImprimir={() => window.print()}
          />
        )}
        <HojasResumen
          hojas={hojas.filter((h) => estaSeleccionada(h.id))}
          nombreMazo={nombreMazo}
          dobleCara={dobleCara}
          desvio={desvio}
        />
      </>
    );
  }

  return (
    <>
      <style>{estilos}</style>

      <div className={"app-visor" + (indice ? " con-indice" : "")}>
        <BarraSuperior
          barajas={todasBarajas}
          mazoActivo={mazoActivo}
          nombreMazo={nombreMazo}
          iconoMazo={iconoSelector}
          onMazo={saltarABaraja}
          onInicio={volverAInicio}
          onOperadores={() => { volverAInicio(); setVerEquipos(true); }}
          onPartidas={() => { volverAInicio(); setVerPartidas("1"); }}
          onMazosImpresion={() => { volverAInicio(); abrirMazos(); }}
          mazosImpresion={mazosImpresion.mazos.length}
          tipos={tipos}
          filtro={filtro}
          onFiltro={setFiltro}
          cartas={cartas}
          visibles={visibles.length}
          seleccionadas={seleccionadas.length}
          total={cartas.length}
          onIndice={() => setIndice(true)}
          onIr={irACarta}
          onImprimir={() => setDialogo(true)}
          hayFichas={!!fichas}
          onFichas={() => setVerFichas(true)}
          hayMiniaturas={cartasConMiniaturas.length > 0}
          onMiniaturas={() => setVerMiniaturas(true)}
          hayCenitales={hayOperativos}
          onCrearBanda={() => { setBandaCenital(null); setVerCenitales(true); }}
          bandas={bandasMazo}
          onBanda={(b) => { setBandaCenital(b); setVerCenitales(true); }}
          hayVersiones={hayVersiones}
          pendientes={pendientes && !pendientes.desconocido ? pendientes.cartas.length : 0}
          onVersiones={() => setVerVersiones(true)}
          usuario={usuario}
          avatarUrl={userAvatarUrl(usuario)}
          onLogout={cerrarSesion}
        />

        <div className="rejilla" ref={tiraRef}>
          {visibles.map((c, i) => (
            <MiniCarta
              key={c.id}
              indice={i}
              carta={c}
              seleccionada={estaSeleccionada(c.id)}
              activa={c.id === transicionId && c.id !== detalleId}
              onAbrir={abrirDetalle}
              onAlternar={alternar}
            />
          ))}
          {!visibles.length && <p className="tenue">No hay cartas de este tipo en la baraja.</p>}
        </div>
      </div>

      {indice && (
        <Indice
          cartas={cartas}
          nombreMazo={nombreMazo}
          actual={detalleId}
          onIr={irACarta}
          onCerrar={() => setIndice(false)}
        />
      )}

      {detalle && (
        <DetalleCarta
          carta={detalle}
          conIndice={indice}
          nombreMazo={nombreMazo}
          icono={iconoMazoUrl}
          seleccionada={estaSeleccionada(detalle.id)}
          onAlternar={alternar}
          onAMazo={(id) => abrirAMazo([id])}
          onCerrar={cerrarDetalle}
          onAnterior={() => irRelativo(-1)}
          onSiguiente={() => irRelativo(1)}
          narrando={narrando}
          onNarrar={() => setNarrando((n) => !n)}
        />
      )}

      {verFichas && fichas && (
        <FichasAmpliadas fichas={fichas} nombreMazo={nombreMazo} onCerrar={() => setVerFichas(false)} />
      )}

      {dialogo && (
        <DialogoImpresion
          formato={formato}
          onFormato={setFormatoId}
          incluirDorsos={incluirDorsos}
          onDorsos={setIncluirDorsos}
          fichas={fichas}
          incluirFichas={incluirFichas}
          onFichas={setIncluirFichas}
          impresoras={impresoras}
          impresoraId={impresoraId}
          onImpresora={setImpresoraId}
          onImpresoras={setImpresoras}
          cartas={cartas}
          estaSeleccionada={estaSeleccionada}
          onAlternar={alternar}
          onTodas={marcarTodo}
          onNinguna={desmarcarTodo}
          onInvertir={invertirTodo}
          seleccionadas={seleccionadas}
          total={cartas.length}
          hayFiltro={filtro.length > 0}
          onAMazo={() => abrirAMazo(seleccionadas.map((c) => c.id))}
          onCerrar={() => setDialogo(false)}
          onImprimir={imprimirBaraja}
        />
      )}

      {verMiniaturas && (
        <DialogoImprimirMiniaturas
          cartas={cartasConMiniaturas}
          onCerrar={() => {
            setVerMiniaturas(false);
            setPlanchaMiniaturas(null);
          }}
          onImprimir={(piezas) => {
            flushSync(() => setPlanchaMiniaturas(piezas));
            window.print();
          }}
        />
      )}

      {verCenitales && (
        <DialogoFichasCenitales
          banda={bandaCenital}
          onGuardarBanda={async (datos) => {
            // Sin banda abierta se crea una; después, el mismo diálogo sigue con
            // ella, así que guardar otra vez actualiza en vez de duplicar.
            const fila = bandaCenital
              ? await actualizarBanda(bandaCenital.id, { ...datos, faccion: bandaCenital.faccion })
              : await crearBanda({ ...datos, faccion: mazo.clave });
            const banda = normalizarBanda(fila);
            setBandasMazo((previas) => [banda, ...previas.filter((b) => b.id !== banda.id)]);
            setBandaCenital(banda);
            return banda;
          }}
          cartas={cartas}
          tokens={fichas}
          onCerrar={() => {
            setVerCenitales(false);
            setPlanchaCenitales(null);
            setBandaCenital(null);
          }}
          onImprimir={(plancha) => {
            flushSync(() => setPlanchaCenitales(plancha));
            window.print();
          }}
        />
      )}

      {verVersiones && hayVersiones && (
        <DialogoVersiones
          baraja={mazo}
          impreso={pendientes}
          onCerrar={() => setVerVersiones(false)}
          onAMazo={(ids) => {
            setVerVersiones(false);
            abrirAMazo(ids);
          }}
        />
      )}

      {porConfirmar && (
        <ConfirmarImpresion
          nombre={porConfirmar.nombre}
          version={porConfirmar.version}
          cuantas={porConfirmar.cartas.length}
          completa={porConfirmar.completa}
          onSi={() => {
            registro.registrar(porConfirmar);
            setPorConfirmar(null);
          }}
          onNo={() => setPorConfirmar(null)}
        />
      )}

      {aMazo && (
        <AnadirAMazo
          mazos={mazosImpresion.mazos}
          cuantas={aMazo.length}
          estado={mazosImpresion.estado}
          error={mazosImpresion.error}
          onAnadir={(id) => mazosImpresion.anadir(id, aMazo)}
          onCrear={(nombre) => mazosImpresion.crear(nombre, aMazo)}
          onCerrar={() => {
            mazosImpresion.limpiarError();
            setAMazo(null);
          }}
        />
      )}

      {planchaMiniaturas ? (
        <HojasMiniaturas piezas={planchaMiniaturas} nombreMazo={nombreMazo} />
      ) : planchaCenitales ? (
        <HojasCenitales plancha={planchaCenitales} nombreMazo={bandaCenital?.nombre || nombreMazo} tokens={fichas} />
      ) : (
        <HojasImpresion
          cartas={seleccionadas}
          formato={formato}
          incluirDorsos={incluirDorsos}
          nombreMazo={nombreMazo}
          icono={iconoMazoUrl}
          fichas={fichas}
          incluirFichas={incluirFichas}
          desvio={desvio}
        />
      )}
    </>
  );
}

async function procesarVerificacionPendiente() {
  const params = new URLSearchParams(window.location.search);
  const userId = params.get("userId");
  const secret = params.get("secret");
  if (!params.get("verify") || !userId || !secret) return;

  await completeVerification(userId, secret);
  window.history.replaceState(null, "", window.location.pathname + window.location.hash);
}

function procesarErrorOAuthPendiente() {
  const params = new URLSearchParams(window.location.search);
  if (!params.get("oauth_error")) return "";

  params.delete("oauth_error");
  const search = params.toString();
  window.history.replaceState(null, "", window.location.pathname + (search ? `?${search}` : "") + window.location.hash);
  return "No se pudo iniciar sesión con Google.";
}

function estadoParaUsuario(user) {
  if (!user) return "login";
  if (!user.emailVerification) return "no-verificado";
  if (!Array.isArray(user.labels) || !user.labels.includes("aceptado")) return "pendiente";
  return "cargando";
}

function PantallaEstado({ texto, detalle, ayuda, accion, onAccion, accionSecundaria, onAccionSecundaria, error, cargando = false }) {
  return (
    <>
      <style>{estilos}</style>
      <div className="app-visor pantalla-acceso">
        <div className={"panel pantalla-estado" + (cargando ? " cargando" : "")} role={cargando ? "status" : undefined}>
          {cargando && <span className="cargador" aria-hidden="true" />}
          <p>{texto}</p>
          {detalle && <p className="tenue">{detalle}</p>}
          {ayuda && <p className="tenue">{ayuda}</p>}
          {error && <p className="error">{error}</p>}
          {(accion || accionSecundaria) && (
            <div className="pantalla-acciones">
              {accion && <button className="btn btn-primario" onClick={onAccion}>{accion}</button>}
              {accionSecundaria && <button className="btn" onClick={onAccionSecundaria}>{accionSecundaria}</button>}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function LoginAppwrite({ error, onLogin, onGoogleLogin, onRegister }) {
  const [modo, setModo] = useState("login");
  const [verPolitica, setVerPolitica] = useState(false);
  const [leida, setLeida] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [enviando, setEnviando] = useState(false);

  const enviar = async (event) => {
    event.preventDefault();
    setEnviando(true);
    if (modo === "registro") await onRegister(email, password, name);
    else await onLogin(email, password);
    setEnviando(false);
  };

  return (
    <>
      <style>{estilos}</style>
      <div className="app-visor pantalla-acceso">
        <form className="panel pantalla-login" onSubmit={enviar}>
          <h1 className="portada-marca">KT Cartas</h1>
          <p className="tenue">{modo === "registro" ? "Crear cuenta" : "Acceso con Appwrite"}</p>
          {modo === "registro" && (
            <label>
              Nombre (opcional)
              <input value={name} onChange={(e) => setName(e.target.value)} type="text" autoComplete="name" />
            </label>
          )}
          <label>
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required autoComplete="email" />
          </label>
          <label style={{ marginBottom: 16 }}>
            Contraseña
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required autoComplete="current-password" />
          </label>
          {/* Información previa a la recogida (art. 13 RGPD): se enseña antes de
              enviar nada, y para registrarse hay que confirmar que se ha leído. */}
          {modo === "registro" && (
            <label className="check-linea">
              <input type="checkbox" checked={leida} onChange={(e) => setLeida(e.target.checked)} required />
              <span>
                He leído la{" "}
                <button type="button" className="enlace" onClick={() => setVerPolitica(true)}>política de privacidad</button>
              </span>
            </label>
          )}
          {error && <p className="error">{error}</p>}
          <div className="botones">
          <button className="btn btn-primario" disabled={enviando || (modo === "registro" && !leida)}>{enviando ? "Enviando…" : modo === "registro" ? "Registrarse" : "Entrar"}</button>
          {modo === "login" && (
            <button type="button" className="btn" onClick={onGoogleLogin} disabled={enviando}>
              Entrar con Google
            </button>
          )}
          <button type="button" className="btn" onClick={() => setModo(modo === "registro" ? "login" : "registro")}>
            {modo === "registro" ? "Ya tengo cuenta" : "Registrarse"}
          </button>
          </div>
          <p className="tenue pie">
            <button type="button" className="enlace" onClick={() => setVerPolitica(true)}>Privacidad</button>
            {" · "}Sin cookies de publicidad ni analítica.
          </p>
        </form>
        {verPolitica && <PoliticaPrivacidad onCerrar={() => setVerPolitica(false)} />}
      </div>
    </>
  );
}
