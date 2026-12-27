import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { leerInvitado, guardarInvitado, borrarInvitado, normalizarInvitado } from '../services/almacenLocal';
import { toast } from '../services/toastBus';

// Sin cuenta no hay servidor que cambie el perfil por su cuenta (ver
// applyProfileLocally en useAuth): no hay nada que reflejar. Fuera del hook para
// que sea la misma función siempre y no rompa el memo de Ajustes.
const nada = () => {};

/**
 * useInvitado — los datos de quien usa la app SIN CUENTA, con la MISMA forma que
 * devuelve useAuth (user, settings, shifts, activeShift… y saveToCloud), para que
 * las pantallas no tengan que saber dónde se guarda lo que enseñan. La diferencia
 * es que aquí `saveToCloud` escribe en el móvil (services/almacenLocal).
 *
 * El perfil del invitado no tiene empresa verificada: para el resto de la app es
 * alguien "fuera de ANGED", así que ve los festivos de toda España, los permisos
 * del Estatuto y los objetivos que se ponga a mano. Lo de la empresa y el convenio
 * va con la cuenta.
 */
export const useInvitado = () => {
  const [datos, setDatos] = useState(null); // null = aún leyendo del móvil
  // El último estado SIEMPRE, para que dos guardados seguidos (cerrar el turno y
  // apuntar un día) no se pisen leyendo cada uno una copia vieja.
  const datosRef = useRef(null);

  useEffect(() => {
    let vivo = true;
    leerInvitado().then((d) => {
      if (!vivo) return;
      datosRef.current = d;
      setDatos(d);
    });
    return () => { vivo = false; };
  }, []);

  const escribir = useCallback(async (siguiente) => {
    datosRef.current = siguiente;
    setDatos(siguiente);
    try {
      await guardarInvitado(siguiente);
    } catch (e) {
      console.error('No se pudo guardar en este móvil:', e);
      toast('No se pudo guardar en este móvil: ' + (e?.message || e), 'error');
      throw e;
    }
  }, []);

  const saveToCloud = useCallback(async (updates) => {
    const prev = datosRef.current || normalizarInvitado(null);
    const next = { ...prev };
    if (updates.shifts !== undefined) next.shifts = updates.shifts;
    if (updates.profile !== undefined) next.profile = { ...prev.profile, ...updates.profile };
    if (updates.settings !== undefined) next.settings = updates.settings;
    if (updates.activeShift !== undefined) next.activeShift = updates.activeShift;
    if (updates.workTimeAccumulated !== undefined) next.workTimeAccumulated = updates.workTimeAccumulated;
    if (updates.isBreakActive !== undefined) next.isBreakActive = updates.isBreakActive;
    if (updates.breakStartTime !== undefined) next.breakStartTime = updates.breakStartTime;
    await escribir(next);
  }, [escribir]);

  // Tras pasar los datos a una cuenta: el móvil se queda vacío, para que al cerrar
  // sesión no reaparezca una copia vieja de lo que ya está en la nube.
  const vaciar = useCallback(async () => {
    const vacio = normalizarInvitado(null);
    datosRef.current = vacio;
    setDatos(vacio);
    await borrarInvitado().catch((e) => console.error('No se pudo vaciar el móvil:', e?.message));
  }, []);

  const noPreguntarMasA = useCallback((uid) => {
    const prev = datosRef.current || normalizarInvitado(null);
    if (prev.rechazadoPor.includes(uid)) return Promise.resolve();
    return escribir({ ...prev, rechazadoPor: [...prev.rechazadoPor, uid] });
  }, [escribir]);

  const profile = datos?.profile;
  const user = useMemo(() => (profile ? {
    ...profile,
    isGuest: true,
    company: '',
    companyVerified: false,
    store: '',
    rank: '',
  } : null), [profile]);

  return {
    loading: datos === null,
    user,
    datos,
    saveToCloud,
    applyProfileLocally: nada,
    vaciar,
    noPreguntarMasA,
    settings: datos?.settings || normalizarInvitado(null).settings,
    shifts: datos?.shifts || [],
    activeShift: datos?.activeShift || null,
    workTimeAccumulated: datos?.workTimeAccumulated || 0,
    isBreakActive: datos?.isBreakActive || false,
    breakStartTime: datos?.breakStartTime || null,
  };
};
