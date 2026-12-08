// Menú de la cuenta: avatar en la barra y, al pulsarlo, quién eres, tus datos
// (RGPD) y la salida. Vive aparte porque lo usan todas las cabeceras; por eso
// los diálogos de privacidad se montan aquí y no suben por props hasta App.jsx.

import { useState } from "react";
import { createPortal } from "react-dom";
import useCierreExterno from "./useCierreExterno.js";
import DialogoMisDatos from "./DialogoMisDatos.jsx";
import PoliticaPrivacidad from "./PoliticaPrivacidad.jsx";

export default function MenuUsuario({ usuario, avatarUrl, onLogout }) {
  const { ref, abierto, alternar, cerrar } = useCierreExterno();
  const [dialogo, setDialogo] = useState(null);

  if (!usuario) return null;

  const nombre = usuario.name || usuario.email || "Usuario";

  return (
    <div className="usuario-menu" ref={ref}>
      <button
        className="usuario-boton"
        type="button"
        onClick={alternar}
        aria-haspopup="menu"
        aria-expanded={abierto}
        title="Menú de usuario"
      >
        <img src={avatarUrl} alt="" />
        <span className="larga">{nombre}</span>
      </button>
      {abierto && (
        <div className="usuario-popup" role="menu">
          <div className="usuario-resumen">
            <img src={avatarUrl} alt="" />
            <div>
              <strong>{nombre}</strong>
              <span>{usuario.email}</span>
            </div>
          </div>
          <button className="btn ancho" type="button" onClick={() => { cerrar(); setDialogo("datos"); }} role="menuitem">
            Mis datos y privacidad
          </button>
          <button className="btn ancho" type="button" onClick={onLogout} role="menuitem">
            Cerrar sesión
          </button>
        </div>
      )}
      {/* Portal: el backdrop-filter de la barra haría de caja contenedora del
          position: fixed y el modal quedaría encerrado en la cabecera. */}
      {dialogo && createPortal(
        dialogo === "datos"
          ? <DialogoMisDatos usuario={usuario} onPolitica={() => setDialogo("politica")} onCerrar={() => setDialogo(null)} />
          : <PoliticaPrivacidad onCerrar={() => setDialogo("datos")} />,
        document.body,
      )}
    </div>
  );
}
