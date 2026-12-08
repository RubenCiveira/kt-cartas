// «Mis datos y privacidad»: los derechos del RGPD que se pueden ejercer sin
// escribir a nadie. Descargar (arts. 15 y 20) y borrar la cuenta (art. 17).
//
// Borrar pide escribir BORRAR porque no tiene vuelta atrás: se lleva bandas,
// mazos y registro de impresiones. Al terminar se recarga la página, que sin
// sesión vuelve a la pantalla de acceso; no se pasa por `logout()` porque la
// sesión ya no existe y fallaría.

import { useId, useState } from "react";
import { borrarCuenta, exportarMisDatos } from "../appwrite.js";

const PALABRA = "BORRAR";

export default function DialogoMisDatos({ usuario, onPolitica, onCerrar }) {
  const id = useId();
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");
  const [confirmacion, setConfirmacion] = useState("");

  async function descargar() {
    setOcupado("exportar");
    setError("");
    try {
      const datos = await exportarMisDatos();
      const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" }));
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `kt-cartas-mis-datos-${new Date().toISOString().slice(0, 10)}.json`;
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (e) {
      setError(e.message || "No se pudieron exportar los datos.");
    } finally {
      setOcupado("");
    }
  }

  async function borrar(e) {
    e.preventDefault();
    if (confirmacion !== PALABRA) return;
    setOcupado("borrar");
    setError("");
    try {
      await borrarCuenta();
      window.location.replace(window.location.pathname);
    } catch (e) {
      setError(e.message || "No se pudo borrar la cuenta.");
      setOcupado("");
    }
  }

  const cerrar = () => { if (!ocupado) onCerrar(); };

  return (
    <div className="modal-fondo" onClick={cerrar}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-titulo`}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === "Escape") cerrar(); }}
      >
        <div className="modal-cabecera">
          <h2 id={`${id}-titulo`}>Mis datos y privacidad</h2>
          <button type="button" className="btn btn-mini" disabled={!!ocupado} onClick={cerrar}>Cerrar</button>
        </div>

        <p className="parrafo">
          Cuenta: <strong>{usuario.email}</strong>.{" "}
          <button type="button" className="enlace" onClick={onPolitica}>Ver la política de privacidad</button>
        </p>

        <h3>Descargar mis datos</h3>
        <p className="parrafo tenue">
          Un fichero JSON con tu cuenta, sesiones, bandas, mazos de impresión, registro de impresiones y
          las preferencias guardadas en este navegador.
        </p>
        <button type="button" className="btn" disabled={!!ocupado} onClick={descargar}>
          {ocupado === "exportar" ? "Preparando…" : "Descargar copia"}
        </button>

        <h3>Borrar mi cuenta</h3>
        <form onSubmit={borrar}>
          <p className="parrafo tenue">
            Se borran para siempre tu cuenta, tus bandas, mazos y registro de impresiones. No se puede
            deshacer. Escribe <strong>{PALABRA}</strong> para confirmar.
          </p>
          <input
            type="text"
            aria-label={`Escribe ${PALABRA} para confirmar`}
            value={confirmacion}
            onChange={(e) => setConfirmacion(e.target.value)}
            disabled={!!ocupado}
            autoComplete="off"
          />
          <div className="modal-pie">
            <span />
            <button type="submit" className="btn btn-peligro" disabled={!!ocupado || confirmacion !== PALABRA}>
              {ocupado === "borrar" ? "Borrando…" : "Borrar mi cuenta"}
            </button>
          </div>
        </form>

        {error && <p className="aviso-filtro" role="alert">{error}</p>}
      </div>
    </div>
  );
}
