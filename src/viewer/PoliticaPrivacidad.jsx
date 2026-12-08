// Política de privacidad (información del art. 13 RGPD). Se abre desde la
// pantalla de acceso —antes de dar ningún dato— y desde el menú de usuario.
//
// Si cambia lo que la app guarda o a quién se lo manda (una tabla nueva, otro
// proveedor de login, analítica…), este texto tiene que cambiar con ello y
// `REVISION_POLITICA` también.

import { useId } from "react";
import { CONTACTO, MESES_CUENTA_PENDIENTE, RESPONSABLE, REVISION_POLITICA } from "../privacidad.js";

export default function PoliticaPrivacidad({ onCerrar }) {
  const id = useId();
  const contacto = CONTACTO
    ? <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>
    : <span className="error">[falta VITE_PRIVACIDAD_CONTACTO]</span>;

  return (
    <div className="modal-fondo" onClick={onCerrar}>
      <div
        className="modal politica"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-titulo`}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === "Escape") onCerrar(); }}
      >
        <div className="modal-cabecera">
          <h2 id={`${id}-titulo`}>Privacidad</h2>
          <button type="button" className="btn btn-mini" onClick={onCerrar} autoFocus>Cerrar</button>
        </div>

        <p className="parrafo tenue">Última revisión: {REVISION_POLITICA}.</p>

        <h3>Quién trata tus datos</h3>
        <p className="parrafo">
          KT Cartas es una herramienta privada y sin ánimo de lucro para un grupo de amigos que juegan
          a Kill Team. El responsable es{" "}
          {RESPONSABLE || <span className="error">[falta VITE_PRIVACIDAD_RESPONSABLE]</span>}.
          Para cualquier cosa sobre tus datos escribe a {contacto}.
        </p>

        <h3>Qué datos se guardan y para qué</h3>
        <ul className="parrafo">
          <li>
            <strong>Tu cuenta</strong>: email, contraseña (cifrada, nadie puede leerla), el nombre si lo
            das, si has verificado el correo y si tu acceso está aceptado. Sirve para que entres y para
            que solo accedan personas conocidas.
          </li>
          <li>
            <strong>Solicitud de acceso</strong>: al verificar el correo se avisa por email al
            administrador con tu email, nombre e identificador para que decida si te da acceso.
          </li>
          <li>
            <strong>Lo que creas en la app</strong>: bandas, mazos de impresión y registro de lo que has
            impreso. Solo tú puedes verlos.
          </li>
          <li>
            <strong>Liga</strong>, solo si te apuntas como jugador: el nombre de jugador que elijas, las
            partidas que juegas (rival, fecha, lugar, facción, turno, estado de tus operativos y
            puntos) y tu clasificación. <strong>Los ven todos los usuarios aceptados de la app</strong>:
            para eso existe la liga. Puedes darte de baja cuando quieras.
          </li>
          <li>
            <strong>Sesiones y seguridad</strong>: el servidor registra fecha, IP y navegador de tus
            inicios de sesión para mantenerte conectado y detectar abusos.
          </li>
          <li>
            <strong>En tu navegador</strong> (no sale de él): la sesión, el formato de impresión y la
            calibración de impresoras. Son imprescindibles para que la app funcione, por eso no se pide
            consentimiento. No hay cookies de publicidad ni analítica.
          </li>
        </ul>

        <h3>Base legal</h3>
        <p className="parrafo">
          Prestarte el servicio que pides al registrarte (art. 6.1.b RGPD) y, para los registros de
          seguridad, el interés legítimo en mantener la app segura (art. 6.1.f).
        </p>

        <h3>Quién más interviene</h3>
        <ul className="parrafo">
          <li>Los datos se guardan en un servidor Appwrite gestionado por el propio responsable.</li>
          <li>
            La web se sirve desde GitHub Pages (GitHub Inc., EE. UU., adherida al Marco de Privacidad
            de Datos UE-EE. UU.), que recibe tu IP al cargar la página.
          </li>
          <li>Los correos de verificación y aviso salen por el servicio de correo del servidor.</li>
          <li>
            Si eliges «Entrar con Google», Google te identifica y nos pasa tu nombre y email. Es
            opcional: puedes registrarte solo con email.
          </li>
        </ul>
        <p className="parrafo">No se venden ni se ceden datos a nadie más.</p>

        <h3>Cuánto tiempo</h3>
        <p className="parrafo">
          Mientras tengas la cuenta. Si la borras, se eliminan al momento la cuenta, tus bandas, mazos,
          registro de impresiones, tu perfil de jugador y la solicitud de acceso. Las partidas que
          jugaste se conservan para tu rival, pero sin nada que te identifique. Las cuentas que no se aceptan se borran a
          los {MESES_CUENTA_PENDIENTE} meses. Los registros técnicos del servidor se purgan
          periódicamente.
        </p>

        <h3>Tus derechos</h3>
        <p className="parrafo">
          Puedes acceder a tus datos, corregirlos, borrarlos, llevártelos, limitar su uso u oponerte.
          Desde el menú de usuario, «Mis datos y privacidad», puedes descargar una copia de todo y
          borrar tu cuenta tú mismo. Para lo demás escribe a {contacto}. Si crees que no se respetan
          tus derechos puedes reclamar ante la Agencia Española de Protección de Datos
          ({" "}<a href="https://www.aepd.es" target="_blank" rel="noreferrer">aepd.es</a>).
        </p>
      </div>
    </div>
  );
}
