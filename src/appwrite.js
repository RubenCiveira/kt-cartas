import { Account, Avatars, Channel, Client, Functions, ID, OAuthProvider, Permission, Query, Realtime, Role, Storage, TablesDB } from "appwrite";
import { datosDeBanda } from "./data/bandas.js";
import { serializarEstado } from "./data/liga.js";

export const APPWRITE_ENDPOINT = import.meta.env.VITE_APPWRITE_ENDPOINT || "https://appwrite.civeira.net/v1";
export const APPWRITE_PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID || "6a78dce100015acd19b2";
export const APPWRITE_ASSETS_BUCKET_ID = import.meta.env.VITE_APPWRITE_ASSETS_BUCKET_ID || "deck_assets";
export const APPWRITE_REVIEW_FUNCTION_ID = import.meta.env.VITE_APPWRITE_REVIEW_FUNCTION_ID || "notify_verified_user";
export const APPWRITE_DATABASE_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID || "kt_cartas";
export const APPWRITE_PRINT_DECKS_TABLE_ID = import.meta.env.VITE_APPWRITE_PRINT_DECKS_TABLE_ID || "print_decks";
export const APPWRITE_PRINTED_DECKS_TABLE_ID =
  import.meta.env.VITE_APPWRITE_PRINTED_DECKS_TABLE_ID || "printed_decks";

export const APPWRITE_BANDAS_TABLE_ID = import.meta.env.VITE_APPWRITE_BANDAS_TABLE_ID || "bandas";
export const APPWRITE_DELETE_ACCOUNT_FUNCTION_ID =
  import.meta.env.VITE_APPWRITE_DELETE_ACCOUNT_FUNCTION_ID || "delete_account";

const client = new Client().setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID);
let storageJwt = "";

export const account = new Account(client);
export const avatars = new Avatars(client);
export const storage = new Storage(client);
export const functions = new Functions(client);
export const tablesDB = new TablesDB(client);

export function userAvatarUrl(user) {
  const name = user?.name || user?.email || "Usuario";
  return avatars.getInitials(name, 80, 80).toString();
}

export function fileUrl(fileId) {
  const url = new URL(storage.getFileView(APPWRITE_ASSETS_BUCKET_ID, fileId).toString());
  if (storageJwt) url.searchParams.set("jwt", storageJwt);
  return url.toString();
}

export async function getSessionUser() {
  try {
    clearClientJwt();
    const user = await account.get();
    await refreshStorageJwt();
    return user;
  } catch (error) {
    if (error.code !== 401) throw error;
    return null;
  }
}

export async function login(email, password) {
  clearClientJwt();
  try {
    await account.createEmailPasswordSession(email, password);
  } catch (error) {
    if (!String(error.message || "").includes("another session is active")) throw error;
  }
  return getSessionUser();
}

export function loginWithGoogle() {
  clearClientJwt();
  const successUrl = cleanCurrentUrl();
  const failureUrl = new URL(successUrl);
  failureUrl.searchParams.set("oauth_error", "1");
  account.createOAuth2Session({
    provider: OAuthProvider.Google,
    success: successUrl.toString(),
    failure: failureUrl.toString(),
  });
}

export async function register(email, password, name) {
  clearClientJwt();
  await account.create(ID.unique(), email, password, name || undefined);
  await account.createEmailPasswordSession(email, password);
  await refreshStorageJwt();
  await sendVerification();
  return account.get();
}

export async function sendVerification() {
  const url = `${window.location.origin}${window.location.pathname}?verify=1`;
  return account.createVerification(url);
}

export async function completeVerification(userId, secret) {
  return account.updateVerification(userId, secret);
}

export async function requestAccessReview(userId) {
  const execution = await functions.createExecution({
    functionId: APPWRITE_REVIEW_FUNCTION_ID,
    body: JSON.stringify({ userId }),
  });
  const body = execution.responseBody ? JSON.parse(execution.responseBody) : {};
  if (execution.responseStatusCode >= 400 || body.ok === false) {
    throw new Error(body.message || body.reason || "No se pudo solicitar la revisión.");
  }
  return body;
}

export async function logout() {
  storageJwt = "";
  clearClientJwt();
  await account.deleteSession("current");
}

// ---------- Derechos RGPD ----------
//
// Acceso y portabilidad (arts. 15 y 20): todo lo que la app guarda de quien
// pregunta, en un JSON descargable. Sale de las mismas tablas que lee la app,
// paginando hasta el final en vez de con los límites de pantalla. La fila de
// `access_requests` no es legible desde el cliente; repite email, nombre y
// estado, que ya van en `cuenta`.
export async function exportarMisDatos() {
  const cuenta = await account.get();
  // Las partidas no tienen `userId`: son de dos jugadores, y se buscan por lado.
  const sinTabla = (error) => { if (error.code === 404) return []; throw error; };
  const [sesiones, actividad, bandas, mazos, impresiones, jugador, partidasA, partidasB, estadosPartida] = await Promise.all([
    account.listSessions().then((r) => r.sessions).catch(() => []),
    account.listLogs().then((r) => r.logs).catch(() => []),
    todasLasFilas(APPWRITE_BANDAS_TABLE_ID, cuenta.$id),
    todasLasFilas(APPWRITE_PRINT_DECKS_TABLE_ID, cuenta.$id),
    todasLasFilas(APPWRITE_PRINTED_DECKS_TABLE_ID, cuenta.$id),
    todasLasFilas("jugadores", cuenta.$id),
    todasLasFilasDe("partidas", [Query.equal("jugadorA", cuenta.$id)]).catch(sinTabla),
    todasLasFilasDe("partidas", [Query.equal("jugadorB", cuenta.$id)]).catch(sinTabla),
    todasLasFilas("partida_estados", cuenta.$id),
  ]);
  const liga = { jugador: jugador[0] || null, partidas: [...partidasA, ...partidasB], estadosPartida };
  return {
    exportado: new Date().toISOString(),
    cuenta: {
      id: cuenta.$id, nombre: cuenta.name, email: cuenta.email,
      emailVerificado: cuenta.emailVerification, etiquetas: cuenta.labels,
      creada: cuenta.$createdAt, actualizada: cuenta.$updatedAt,
      ultimoAcceso: cuenta.accessedAt, preferencias: cuenta.prefs,
    },
    sesiones, actividad, bandas, mazosImpresion: mazos, impresiones, liga,
    navegador: datosLocales(),
  };
}

async function todasLasFilas(tableId, userId) {
  const filas = [];
  for (;;) {
    let page;
    try {
      page = await tablesDB.listRows({
        databaseId: APPWRITE_DATABASE_ID,
        tableId,
        queries: [
          Query.equal("userId", userId), Query.limit(100),
          ...(filas.length ? [Query.cursorAfter(filas[filas.length - 1].$id)] : []),
        ],
      });
    } catch (error) {
      if (error.code === 404) return filas;
      throw error;
    }
    filas.push(...page.rows);
    if (page.rows.length < 100) return filas;
  }
}

// Las preferencias de este navegador (formato y calibración de impresora). No
// salen de él, pero son datos de la persona y van en la copia.
function datosLocales() {
  const datos = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const clave = localStorage.key(i);
      if (clave.startsWith("kt-")) datos[clave] = localStorage.getItem(clave);
    }
  } catch { /* localStorage bloqueado: no hay nada que exportar */ }
  return datos;
}

// Supresión (art. 17): la Function `delete_account` borra filas y usuario con la
// API key, porque el SDK web solo puede bloquear la cuenta. Tras ella la sesión
// ya no existe; se limpia también lo guardado en este navegador.
export async function borrarCuenta() {
  const execution = await functions.createExecution({
    functionId: APPWRITE_DELETE_ACCOUNT_FUNCTION_ID,
    body: "{}",
    method: "POST",
  });
  const body = execution.responseBody ? JSON.parse(execution.responseBody) : {};
  if (execution.responseStatusCode >= 400 || body.ok === false) {
    throw new Error(body.message || "No se pudo borrar la cuenta.");
  }
  storageJwt = "";
  clearClientJwt();
  try {
    for (const clave of Object.keys(localStorage)) {
      if (clave.startsWith("kt-") || clave.startsWith("cookieFallback")) localStorage.removeItem(clave);
    }
  } catch { /* nada que limpiar */ }
  return body;
}

export async function fetchFileBlobUrl(fileId) {
  const apiPath = `/storage/buckets/${encodeURIComponent(APPWRITE_ASSETS_BUCKET_ID)}/files/${encodeURIComponent(fileId)}/view`;
  const url = new URL(APPWRITE_ENDPOINT + apiPath);
  const data = await client.call("get", url, {
    "X-Appwrite-Project": APPWRITE_PROJECT_ID,
    accept: "*/*",
  }, {}, "arrayBuffer");
  return URL.createObjectURL(new Blob([data]));
}

async function refreshStorageJwt() {
  clearClientJwt();
  const token = await account.createJWT({ duration: 3600 });
  storageJwt = token.jwt;
}

function clearClientJwt() {
  delete client.headers["X-Appwrite-JWT"];
  client.config.jwt = "";
}

function cleanCurrentUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete("oauth_error");
  url.searchParams.delete("verify");
  url.searchParams.delete("userId");
  url.searchParams.delete("secret");
  return url;
}

// ---------- Mazos de impresión ----------
//
// Filas de la tabla `print_decks`, una por mazo. Van en Appwrite y no en
// localStorage para que el mazo sea el mismo en el portátil que en el móvil que
// tienes al lado de la impresora, que es justo cuando se usa.
//
// La tabla tiene rowSecurity, así que los permisos se ponen fila a fila: solo
// su dueño la lee, la cambia y la borra. El `userId` de la columna es para
// poder consultarlos desde el servidor; quien filtra de verdad es Appwrite.

const permisosDe = (userId) => [
  Permission.read(Role.user(userId)),
  Permission.update(Role.user(userId)),
  Permission.delete(Role.user(userId)),
];

export async function listarMazosImpresion(userId) {
  const page = await tablesDB.listRows({
    databaseId: APPWRITE_DATABASE_ID,
    tableId: APPWRITE_PRINT_DECKS_TABLE_ID,
    queries: [Query.equal("userId", userId), Query.orderDesc("$updatedAt"), Query.limit(100)],
  });
  return page.rows;
}

export async function crearMazoImpresion(userId, nombre, cartas = []) {
  return tablesDB.createRow({
    databaseId: APPWRITE_DATABASE_ID,
    tableId: APPWRITE_PRINT_DECKS_TABLE_ID,
    rowId: ID.unique(),
    data: { userId, nombre, cartas, actualizado: new Date().toISOString() },
    permissions: permisosDe(userId),
  });
}

// Los permisos no se tocan al actualizar: son los del alta, y reenviarlos
// obligaría a acertar con el userId en cada guardado.
export async function guardarMazoImpresion(rowId, datos) {
  return tablesDB.updateRow({
    databaseId: APPWRITE_DATABASE_ID,
    tableId: APPWRITE_PRINT_DECKS_TABLE_ID,
    rowId,
    data: { ...datos, actualizado: new Date().toISOString() },
  });
}

export async function borrarMazoImpresion(rowId) {
  return tablesDB.deleteRow({
    databaseId: APPWRITE_DATABASE_ID,
    tableId: APPWRITE_PRINT_DECKS_TABLE_ID,
    rowId,
  });
}

// ---------- Bandas privadas ----------
// El propietario se obtiene de la sesión autenticada. Cada copia de operativo
// conserva un id propio para poder asociarle historial en el futuro.
export async function listarBandas(userId) {
  const bandas = [];
  for (;;) {
    const page = await tablesDB.listRows({
      databaseId: APPWRITE_DATABASE_ID,
      tableId: APPWRITE_BANDAS_TABLE_ID,
      queries: [
        Query.equal("userId", userId), Query.orderDesc("$updatedAt"), Query.limit(100),
        ...(bandas.length ? [Query.cursorAfter(bandas[bandas.length - 1].$id)] : []),
      ],
    });
    bandas.push(...page.rows);
    if (page.rows.length < 100) return bandas;
  }
}

export async function crearBanda(datos) {
  const banda = datosDeBanda({
    ...datos,
    operadores: datos.operadores.map((op) => ({ ...op, id: ID.unique() })),
  });
  const usuario = await account.get();
  return tablesDB.createRow({
    databaseId: APPWRITE_DATABASE_ID,
    tableId: APPWRITE_BANDAS_TABLE_ID,
    rowId: ID.unique(),
    data: { ...banda, userId: usuario.$id },
    permissions: permisosDe(usuario.$id),
  });
}

// Actualiza la misma fila, conservando propietario y permisos del alta.
export async function actualizarBanda(rowId, datos) {
  return tablesDB.updateRow({
    databaseId: APPWRITE_DATABASE_ID,
    tableId: APPWRITE_BANDAS_TABLE_ID,
    rowId,
    data: datosDeBanda(datos),
  });
}

// ---------- Barajas impresas ----------
//
// Filas de la tabla `printed_decks`, una por tirada: qué baraja, en qué versión
// y qué cartas salieron. Es el registro que contesta a «¿la que tengo impresa
// está al día?» cuando el taco de cartas lleva meses en su caja y no hay nada
// escrito en él.
//
// Va en Appwrite por lo mismo que los mazos: se consulta desde el móvil que
// tienes al lado de la impresora. Mismo esquema de permisos por fila.
//
// Se guarda **una fila por tirada** y no una por baraja, para poder decir «esta
// carta la reimprimiste en agosto aunque el resto del mazo sea de junio». Quien
// resume eso es `data/impresiones.js`.

export async function listarImpresiones(userId) {
  const page = await tablesDB.listRows({
    databaseId: APPWRITE_DATABASE_ID,
    tableId: APPWRITE_PRINTED_DECKS_TABLE_ID,
    queries: [Query.equal("userId", userId), Query.orderDesc("$createdAt"), Query.limit(200)],
  });
  return page.rows;
}

export async function registrarImpresion(userId, { baraja, version, cartas = [], completa = false }) {
  return tablesDB.createRow({
    databaseId: APPWRITE_DATABASE_ID,
    tableId: APPWRITE_PRINTED_DECKS_TABLE_ID,
    rowId: ID.unique(),
    data: {
      userId,
      baraja,
      version: version || "",
      cartas,
      completa,
      impreso: new Date().toISOString(),
    },
    permissions: permisosDe(userId),
  });
}

export async function borrarImpresion(rowId) {
  return tablesDB.deleteRow({
    databaseId: APPWRITE_DATABASE_ID,
    tableId: APPWRITE_PRINTED_DECKS_TABLE_ID,
    rowId,
  });
}

export async function listBucketFiles(queries = []) {
  const files = [];
  for (let offset = 0; ; offset += 100) {
    const page = await storage.listFiles(APPWRITE_ASSETS_BUCKET_ID, [
      ...queries,
      Query.limit(100),
      Query.offset(offset),
    ]);
    files.push(...page.files);
    if (files.length >= page.total || page.files.length === 0) return files;
  }
}

export async function fetchJsonFile(fileId, version = "") {
  const apiPath = `/storage/buckets/${encodeURIComponent(APPWRITE_ASSETS_BUCKET_ID)}/files/${encodeURIComponent(fileId)}/view`;
  const url = new URL(APPWRITE_ENDPOINT + apiPath);
  if (version) url.searchParams.set("v", version);
  const data = await client.call("get", url, {
    "X-Appwrite-Project": APPWRITE_PROJECT_ID,
    "cache-control": "no-cache",
    accept: "application/json",
  });
  if (typeof data?.message === "string") return JSON.parse(data.message);
  return data;
}

// ---------- Liga: jugadores, ligas, torneos y partidas ----------
//
// Lectura para cualquier usuario aceptado (permiso de tabla). Escrituras:
//
// - `ligas` y `torneos`: directas, con permiso de tabla para `label:master`.
// - `jugadores` y `partidas`: solo la Function `partidas`, que sabe quién llama
//   y valida quién puede crear, empezar o cerrar (ver `accionLiga`).
// - `partida_estados`: directas, cada jugador la suya; la Function las crea al
//   empezar la partida con `update` para su dueño y lo retira al cerrarla.

export const APPWRITE_PARTIDAS_FUNCTION_ID = import.meta.env.VITE_APPWRITE_PARTIDAS_FUNCTION_ID || "partidas";
const TABLAS_LIGA = { jugadores: "jugadores", ligas: "ligas", torneos: "torneos", partidas: "partidas", estados: "partida_estados" };

async function todasLasFilasDe(tableId, queries = []) {
  const filas = [];
  for (;;) {
    const page = await tablesDB.listRows({
      databaseId: APPWRITE_DATABASE_ID,
      tableId,
      queries: [...queries, Query.limit(100), ...(filas.length ? [Query.cursorAfter(filas[filas.length - 1].$id)] : [])],
    });
    filas.push(...page.rows);
    if (page.rows.length < 100) return filas;
  }
}

export const listarJugadores = () => todasLasFilasDe(TABLAS_LIGA.jugadores, [Query.orderAsc("nombre")]);
export const listarLigas = () => todasLasFilasDe(TABLAS_LIGA.ligas, [Query.orderDesc("inicio")]);
export const listarTorneos = () => todasLasFilasDe(TABLAS_LIGA.torneos, [Query.orderDesc("inicio")]);

/** Calendario: todo lo pendiente o en curso, y lo jugado en los últimos `dias`. */
export async function listarCalendario(dias = 45) {
  const desde = new Date(Date.now() - dias * 864e5).toISOString();
  const [abiertas, recientes] = await Promise.all([
    todasLasFilasDe(TABLAS_LIGA.partidas, [Query.equal("estado", ["pendiente", "en_curso"]), Query.orderAsc("fecha")]),
    todasLasFilasDe(TABLAS_LIGA.partidas, [
      Query.equal("estado", ["cerrada", "cancelada"]), Query.greaterThanEqual("fecha", desde), Query.orderDesc("fecha"),
    ]),
  ]);
  return [...abiertas, ...recientes];
}

/** Partidas cerradas jugadas en [desde, hasta): la base de una clasificación de liga. */
export function listarCerradasEntre(desde, hasta) {
  return todasLasFilasDe(TABLAS_LIGA.partidas, [
    Query.equal("estado", "cerrada"),
    Query.greaterThanEqual("fecha", desde),
    ...(hasta ? [Query.lessThan("fecha", hasta)] : []),
  ]);
}

/** Una partida de la liga, recién leída (turno y estado pueden haber cambiado). */
export const obtenerPartidaLiga = (partidaId) =>
  tablesDB.getRow({ databaseId: APPWRITE_DATABASE_ID, tableId: TABLAS_LIGA.partidas, rowId: partidaId });

/** Las partidas pendientes o en curso en las que juega `userId`, por fecha. */
export async function listarMisPartidasLiga(userId) {
  const abiertas = Query.equal("estado", ["pendiente", "en_curso"]);
  const [comoA, comoB] = await Promise.all([
    todasLasFilasDe(TABLAS_LIGA.partidas, [Query.equal("jugadorA", userId), abiertas]),
    todasLasFilasDe(TABLAS_LIGA.partidas, [Query.equal("jugadorB", userId), abiertas]),
  ]);
  return [...comoA, ...comoB].sort((x, y) => new Date(x.fecha) - new Date(y.fecha));
}

export const listarPartidasDeTorneo = (torneoId) =>
  todasLasFilasDe(TABLAS_LIGA.partidas, [Query.equal("torneoId", torneoId), Query.orderAsc("fecha")]);

const filaLiga = (tableId, data) =>
  tablesDB.createRow({ databaseId: APPWRITE_DATABASE_ID, tableId, rowId: ID.unique(), data });
const borrarFilaLiga = (tableId, rowId) => tablesDB.deleteRow({ databaseId: APPWRITE_DATABASE_ID, tableId, rowId });

export const crearLiga = ({ nombre, inicio }) => filaLiga(TABLAS_LIGA.ligas, { nombre, inicio });
export const borrarLiga = (id) => borrarFilaLiga(TABLAS_LIGA.ligas, id);
export const crearTorneo = ({ nombre, descripcion = "", inicio }) => filaLiga(TABLAS_LIGA.torneos, { nombre, descripcion, inicio });
export const borrarTorneo = (id) => borrarFilaLiga(TABLAS_LIGA.torneos, id);

/**
 * Ejecuta una acción de la Function `partidas`: `perfil`, `baja`, `crear`,
 * `reprogramar`, `faccion`, `empezar`, `turno`, `cerrar` o `cancelar`.
 * Devuelve la fila resultante; un rechazo de las reglas llega como Error con
 * el mensaje de la Function.
 */
export async function accionLiga(accion, datos = {}) {
  const execution = await functions.createExecution({
    functionId: APPWRITE_PARTIDAS_FUNCTION_ID,
    body: JSON.stringify({ ...datos, accion }),
    method: "POST",
  });
  let body = {};
  try {
    body = execution.responseBody ? JSON.parse(execution.responseBody) : {};
  } catch { /* respuesta no JSON: se trata como error abajo */ }
  if (execution.responseStatusCode >= 400 || body.ok !== true) {
    throw new Error(body.message || "No se pudo guardar la partida.");
  }
  return body.fila;
}

let realtime = null;

/**
 * Escucha en vivo una partida de liga: su fila compartida (turno, estado) y
 * las dos filas de `partida_estados`. Appwrite solo manda los eventos de las
 * filas que el usuario puede leer: la de su rival la ve porque juega la
 * partida. `onFila(tabla, fila)` recibe la fila ya actualizada, con `tabla`
 * "partidas" o "estados". Devuelve una función para dejar de escuchar.
 */
export function suscribirPartida(partidaId, onFila) {
  realtime ||= new Realtime(client);
  const tabla = (id) => Channel.tablesdb(APPWRITE_DATABASE_ID).table(id);
  const canales = [
    tabla(TABLAS_LIGA.partidas).row(partidaId),
    tabla(TABLAS_LIGA.estados).row(`${partidaId}_a`),
    tabla(TABLAS_LIGA.estados).row(`${partidaId}_b`),
  ];
  let suscripcion = null;
  let cancelada = false;
  realtime
    .subscribe(canales, (evento) => {
      const fila = evento.payload;
      if (!fila?.$id) return;
      onFila(fila.$id === partidaId ? "partidas" : "estados", fila);
    })
    .then((s) => (cancelada ? s.unsubscribe() : (suscripcion = s)))
    .catch(() => { /* sin Realtime, la mesa sigue releyendo cada poco */ });
  return () => {
    cancelada = true;
    suscripcion?.unsubscribe().catch(() => {});
  };
}

/** Crea las filas de estado que falten y les pone sus permisos (acción `mesa`). */
export const prepararMesaLiga = (partidaId) => accionLiga("mesa", { partidaId });

/** Las filas de estado de una partida empezada (una por jugador; `lado` "a" o "b"). */
export const listarEstadosPartida = (partidaId) =>
  todasLasFilasDe(TABLAS_LIGA.estados, [Query.equal("partidaId", partidaId)]);

/**
 * Guarda el estado de los operativos de quien juega, en su propia fila. Solo
 * funciona con la partida en curso: al cerrarla la Function retira el permiso.
 * `estado` es libre (lo define la mesa de juego) y se guarda como JSON.
 */
export async function guardarEstadoJugador(partidaId, lado, estado) {
  return tablesDB.updateRow({
    databaseId: APPWRITE_DATABASE_ID,
    tableId: TABLAS_LIGA.estados,
    rowId: `${partidaId}_${lado}`,
    data: { estado: serializarEstado(estado), actualizado: new Date().toISOString() },
  });
}
