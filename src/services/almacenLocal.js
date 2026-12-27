import { Preferences } from '@capacitor/preferences';

/**
 * Datos de quien usa la app SIN CUENTA (decisión de Óscar, 15-dic-2026): se
 * guardan solo en este móvil.
 *
 * Va en @capacitor/preferences y no en localStorage: en iOS el sistema puede
 * vaciar el almacenamiento del WebView cuando le falta espacio, y aquí está el
 * cuadrante entero de la persona. En la web el plugin usa localStorage por debajo.
 *
 * Todo en una sola clave JSON: son unos 30 KB por año apuntado, y así leer y
 * guardar es una operación y nunca queda a medias entre dos claves.
 */
const CLAVE = 'mcInvitadoV1';

export const DATOS_VACIOS = Object.freeze({
  profile: {},
  settings: { notifications: true, breakDuration: 15 },
  shifts: [],
  activeShift: null,
  workTimeAccumulated: 0,
  isBreakActive: false,
  breakStartTime: null,
  // uids de las cuentas que ya dijeron "ahora no" a pasar estos datos a la nube:
  // no se les vuelve a preguntar en cada arranque.
  rechazadoPor: [],
});

const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// Lo guardado puede venir de una versión anterior o estar a medias: se rellena lo
// que falte y se descarta lo que no tenga forma de turno, en vez de dejar que un
// día corrupto rompa el calendario entero.
export const normalizarInvitado = (crudo) => {
  const d = esObjeto(crudo) ? crudo : {};
  return {
    ...DATOS_VACIOS,
    profile: esObjeto(d.profile) ? d.profile : {},
    settings: { ...DATOS_VACIOS.settings, ...(esObjeto(d.settings) ? d.settings : {}) },
    shifts: Array.isArray(d.shifts)
      ? d.shifts.filter((s) => esObjeto(s) && typeof s.date === 'string' && typeof s.type === 'string')
      : [],
    activeShift: esObjeto(d.activeShift) ? d.activeShift : null,
    workTimeAccumulated: Number.isFinite(d.workTimeAccumulated) ? d.workTimeAccumulated : 0,
    isBreakActive: d.isBreakActive === true,
    breakStartTime: Number.isFinite(d.breakStartTime) ? d.breakStartTime : null,
    rechazadoPor: Array.isArray(d.rechazadoPor) ? d.rechazadoPor.filter((u) => typeof u === 'string') : [],
  };
};

// Días apuntados sin cuenta que hay que ofrecer subir a la cuenta `uid`: solo los
// que la nube NO tiene (un día que ya está en la cuenta manda sobre la copia del
// móvil, que puede ser más vieja), y nada si esa cuenta ya dijo "ahora no".
export const diasParaSubir = (datosInvitado, shiftsNube, uid) => {
  if (!datosInvitado || !uid || datosInvitado.rechazadoPor.includes(uid)) return [];
  const enNube = new Set(shiftsNube.map((s) => s.date));
  return datosInvitado.shifts.filter((s) => !enNube.has(s.date));
};

export const leerInvitado = async () => {
  try {
    const { value } = await Preferences.get({ key: CLAVE });
    return normalizarInvitado(value ? JSON.parse(value) : null);
  } catch (e) {
    console.error('No se pudieron leer los datos de este móvil:', e?.message);
    return normalizarInvitado(null);
  }
};

export const guardarInvitado = (datos) =>
  Preferences.set({ key: CLAVE, value: JSON.stringify(datos) });

export const borrarInvitado = () => Preferences.remove({ key: CLAVE });
