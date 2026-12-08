// Datos del responsable del tratamiento para la política de privacidad.
//
// Van por variables Vite y no escritos aquí para que el nombre y el correo de
// contacto no queden en el repo. Sin ellos la política sale con un aviso en
// rojo: el RGPD (art. 13.1.a) exige identificar al responsable y cómo
// contactarle, y una política sin eso no informa de nada.

export const RESPONSABLE = import.meta.env.VITE_PRIVACIDAD_RESPONSABLE || "";
export const CONTACTO = import.meta.env.VITE_PRIVACIDAD_CONTACTO || "";

// Fecha de la última revisión del texto de la política. Cámbiala al tocarlo.
export const REVISION_POLITICA = "2026-12-08";

// Plazos de conservación que la política promete: si cambian aquí, cambian en
// el texto, pero cumplirlos (borrar las cuentas no aceptadas) es tarea del
// administrador en la consola de Appwrite.
export const MESES_CUENTA_PENDIENTE = 6;
