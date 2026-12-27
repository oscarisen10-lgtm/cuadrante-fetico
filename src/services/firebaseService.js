import { auth, db, functions } from '../firebase';
import { httpsCallable } from "firebase/functions";
import { esCuentaSocial, revocarAccesoApple } from './socialLogin';
import {
  onAuthStateChanged, signOut, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, sendPasswordResetEmail
} from "firebase/auth";
import {
  doc, setDoc, getDoc, updateDoc, onSnapshot, collection,
  query, getDocs, writeBatch, where, deleteField, arrayRemove,
  arrayUnion, serverTimestamp
} from "firebase/firestore";

/**
 * Wraps a promise with a timeout. If the promise doesn't resolve/reject
 * within `ms` milliseconds, it rejects with a timeout error.
 * Prevents the app from hanging indefinitely if Firestore operations stall.
 */
const withTimeout = (promise, ms = 15000) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Timeout: la operación tardó demasiado. Comprueba tu conexión.')), ms)
    ),
  ]);

/**
 * Llama a una Cloud Function con un tope de espera propio.
 *
 * El SDK trae su propio timeout, pero es de ~70 s: ante un arranque en frío lento
 * o una red mala, los paneles de admin/delegado se quedaban más de un minuto con
 * el "Cargando…" girando, sin decir nada. 20 s da margen de sobra a un cold start
 * real (que ronda los 2-5 s) y falla con un mensaje legible en vez de colgarse.
 *
 * `maxInstances` de las functions acota la concurrencia, no la latencia, así que
 * esto es lo único que protege a la interfaz de una espera indefinida.
 */
const callFunction = async (nombre, payload, ms = 20000) => {
  const fn = httpsCallable(functions, nombre);
  const { data } = await withTimeout(fn(payload), ms);
  return data;
};

/**
 * Ejecuta operaciones en lotes de como máximo `size` (Firestore limita los batch
 * a 500 por commit). Evita que un usuario con muchos turnos (2 años ≈ cientos de
 * documentos) rompa el borrado de cuenta o el guardado masivo.
 */
const commitInChunks = async (items, apply, size = 450) => {
  for (let i = 0; i < items.length; i += size) {
    const batch = writeBatch(db);
    items.slice(i, i + size).forEach((item) => apply(batch, item));
    await batch.commit();
  }
};

// --- AUTH & USER ---

export const subscribeToAuth = (callback) => {
  return onAuthStateChanged(auth, callback);
};

export const subscribeToUserDoc = (uid, callback, onError) => {
  return onSnapshot(doc(db, "users", uid), callback, onError);
};

// ── TURNOS: MODELO MENSUAL (v2) ──────────────────────────────────────────────
// Antes: un documento POR DÍA en users/{uid}/shifts/{YYYY-MM-DD} → cargar la
// ventana de 12 meses costaba ~365 lecturas en cada arranque en frío (en iOS,
// con caché en memoria, eso es CADA apertura de la app: el mayor coste de toda
// la factura de Firestore y varios segundos de espera).
// Ahora: un documento POR MES en users/{uid}/shiftMonths/{YYYY-MM} con un mapa
// days { "DD": { type, hours, isHA, turn } } → la misma ventana son 12-13
// lecturas (~30 veces menos). La app se migra sola la primera vez (ver
// migrateShiftsToMonths) y, mientras queden builds antiguas instaladas que leen
// el modelo diario, seguimos escribiendo TAMBIÉN los docs diarios (dual-write).
// Cuando las builds antiguas mueran, poner LEGACY_SHIFTS_DUAL_WRITE en false.
const LEGACY_SHIFTS_DUAL_WRITE = true;

// Normaliza un turno para guardarlo dentro del mapa days del doc mensual
// (sin date ni id: la fecha es la clave, y el id del cliente no aporta nada).
const cleanShiftData = (s) => ({
  type: s.type || 'work',
  hours: typeof s.hours === 'number' ? s.hours : 0,
  isHA: !!s.isHA,
  ...(s.turn ? { turn: s.turn } : {}),
});

// Agrupa una lista de turnos (o fechas) por mes: { 'YYYY-MM': { 'DD': valor } }.
const groupByMonth = (items, valueOf) => {
  const byMonth = {};
  items.forEach((item) => {
    const date = typeof item === 'string' ? item : item.date;
    if (!date || typeof date !== 'string' || date.length < 10) return;
    const month = date.slice(0, 7);
    const day = date.slice(8, 10);
    if (!byMonth[month]) byMonth[month] = {};
    byMonth[month][day] = valueOf(item);
  });
  return byMonth;
};

/**
 * Suscripción a los turnos (modelo mensual). Devuelve al callback un array plano
 * [{ date: 'YYYY-MM-DD', type, hours, isHA, turn }] idéntico al del modelo
 * antiguo, así que el resto de la app (stats, calendario) no cambia.
 * sinceMonth ('YYYY-MM') acota la ventana de lectura.
 */
export const subscribeToShiftMonths = (uid, callback, onError, sinceMonth) => {
  const monthsRef = collection(db, "users", uid, "shiftMonths");
  const q = sinceMonth ? query(monthsRef, where("month", ">=", sinceMonth)) : monthsRef;
  return onSnapshot(q, (snapshot) => {
    const arr = [];
    snapshot.docs.forEach((docSnap) => {
      const { month, days } = docSnap.data() || {};
      if (!month || !days) return;
      Object.keys(days).forEach((dd) => {
        arr.push({ date: `${month}-${dd}`, ...days[dd] });
      });
    });
    callback(arr);
  }, onError);
};

/** Guarda turnos en los docs mensuales (merge por día: no pisa el resto del mes). */
const saveShiftMonthsBatch = async (uid, shiftsArray) => {
  if (!uid || !shiftsArray.length) return;
  const byMonth = groupByMonth(shiftsArray.filter((s) => s.date), cleanShiftData);
  await commitInChunks(Object.entries(byMonth), (batch, [month, days]) => {
    batch.set(doc(db, "users", uid, "shiftMonths", month), { month, days }, { merge: true });
  });
};

/** Borra días concretos de los docs mensuales (deleteField sobre days.DD). */
const deleteShiftMonthDays = async (uid, dateStrings) => {
  if (!uid || !dateStrings.length) return;
  const byMonth = groupByMonth(dateStrings, () => deleteField());
  await commitInChunks(Object.entries(byMonth), (batch, [month, days]) => {
    batch.set(doc(db, "users", uid, "shiftMonths", month), { month, days }, { merge: true });
  });
};

/** Modelo diario antiguo — solo para el dual-write de compatibilidad. */
const saveShiftsBatchLegacy = async (uid, shiftsArray) => {
  if (!uid || !shiftsArray.length) return;
  const valid = shiftsArray.filter((s) => s.date);
  await commitInChunks(valid, (batch, shift) => {
    batch.set(doc(db, "users", uid, "shifts", shift.date), shift, { merge: true });
  });
};

const deleteShiftsBatchLegacy = async (uid, dateStrings) => {
  if (!uid || !dateStrings.length) return;
  await commitInChunks(dateStrings, (batch, dateStr) => {
    batch.delete(doc(db, "users", uid, "shifts", dateStr));
  });
};

/** Punto de entrada único de escritura de turnos: mensual + diario (compat). */
export const saveShiftsBatch = async (uid, shiftsArray) => {
  await saveShiftMonthsBatch(uid, shiftsArray);
  if (LEGACY_SHIFTS_DUAL_WRITE) await saveShiftsBatchLegacy(uid, shiftsArray);
};

/** Punto de entrada único de borrado de turnos: mensual + diario (compat). */
export const deleteShiftsBatch = async (uid, dateStrings) => {
  await deleteShiftMonthDays(uid, dateStrings);
  if (LEGACY_SHIFTS_DUAL_WRITE) await deleteShiftsBatchLegacy(uid, dateStrings);
};

/**
 * Migración ÚNICA por usuario al modelo mensual: lee los docs diarios (una sola
 * vez, el mismo coste que tenía UNA carga del calendario), los agrupa por mes y
 * marca el perfil con shiftsMonthlyMigratedAt para no repetirla. Es idempotente
 * (re-ejecutarla escribe los mismos datos), así que una carrera entre dos
 * dispositivos es inofensiva. Los docs diarios NO se borran: las builds antiguas
 * siguen leyéndolos hasta que se retire el dual-write.
 */
export const migrateShiftsToMonths = async (uid) => {
  if (!uid) return 0;
  // No-destructiva: si un día YA existe en el modelo mensual (p.ej. el usuario
  // editó el calendario en los segundos que tarda esta migración), ese valor
  // fresco GANA y la migración no lo pisa con el dato antiguo del modelo diario.
  const [dailySnap, monthlySnap] = await Promise.all([
    getDocs(collection(db, "users", uid, "shifts")),
    getDocs(collection(db, "users", uid, "shiftMonths")),
  ]);
  const alreadyMonthly = new Set();
  monthlySnap.docs.forEach((m) => {
    const { month, days } = m.data() || {};
    if (month && days) Object.keys(days).forEach((dd) => alreadyMonthly.add(`${month}-${dd}`));
  });
  const shifts = dailySnap.docs
    .map((d) => d.data())
    .filter((s) => s && s.date && !alreadyMonthly.has(s.date));
  if (shifts.length > 0) {
    await saveShiftMonthsBatch(uid, shifts);
  }
  await setDoc(doc(db, "users", uid), { shiftsMonthlyMigratedAt: Date.now() }, { merge: true });
  console.log(`Turnos migrados al modelo mensual: ${shifts.length} días para ${uid}`);
  return shifts.length;
};

export const loginUser = async (email, password) => {
  const res = await withTimeout(signInWithEmailAndPassword(auth, email, password));
  // Auto-reparación: si el doc de Firestore no existe (registro a medias, doc borrado…),
  // lo creamos para que el usuario deje de ser "huérfano" (Auth sin documento).
  await ensureUserDoc(res.user).catch((e) => console.error('ensureUserDoc (login):', e?.message));
  return res;
};

export const registerUser = async (email, password, profileData) => {
  const res = await withTimeout(createUserWithEmailAndPassword(auth, email, password));
  await crearDocUsuario(res.user.uid, profileData);
  return res;
};

/**
 * Crea el documento users/{uid} de una cuenta nueva con el perfil del formulario de
 * alta. Lo usan el registro con correo y el "completa tu alta" de quien entra por
 * primera vez con Google o Apple (CompletarAlta).
 */
export const crearDocUsuario = async (uid, profileData) => {
  // Quien trabaja fuera de ANGED no tiene delegado de FETICO que le active la
  // cuenta: se quedaría en "pendiente" para siempre viendo solo las noticias.
  // Por eso nace ACTIVA. No es afiliación: solo desbloquea SU propio calendario,
  // no da acceso a datos de nadie. Las reglas permiten este caso concreto.
  const esOtraEmpresa = profileData.companyVerified === false;

  await withTimeout(setDoc(doc(db, "users", uid), {
    profile: {
      ...profileData,
      section: profileData.section || "Sin especificar"
    },
    // Las cuentas de ANGED nacen DESACTIVADAS (solo noticias) hasta que un
    // delegado de FETICO las active. Las reglas de Firestore EXIGEN este campo
    // en el alta; solo el backend (delegadoSetActive) puede cambiarlo después.
    membership: { active: esOtraEmpresa, createdAt: Date.now() },
    settings: { notifications: true, breakDuration: 15 },
    shifts: [],
    // Las cuentas nuevas nacen ya en el modelo mensual de turnos: no hay nada que migrar.
    shiftsMonthlyMigratedAt: Date.now(),
    activeShift: null,
    workTimeAccumulated: 0,
    isBreakActive: false,
    breakStartTime: null
  }));
};

// Mientras el servidor borra la cuenta, el documento desaparece ANTES que la sesión: el
// onSnapshot de useAuth lo ve "huérfano" y, sin esta marca, ensureUserDoc lo volvía a
// crear con el token todavía válido — dejando un perfil fantasma con el email de alguien
// que acaba de pedir que se le borre todo (auditoría 25-oct-2026, H-17).
let cuentaEnBorrado = false;

/** ¿Se está borrando la cuenta ahora mismo? (useAuth: no pedir "completa tu alta"). */
export const estaBorrandoCuenta = () => cuentaEnBorrado;

// Crea el documento users/{uid} si no existe (auto-reparación de "huérfanos":
// cuentas de Auth sin documento en Firestore). Se usa al entrar con correo y al
// arrancar la sesión desde useAuth. Si el doc ya existe, no hace nada.
//
// NO con Google o Apple: esas cuentas nacen al pulsar el botón, sin formulario, y
// rellenarles un perfil inventado (Supercor, "Centro sin definir") es justo lo que
// pasaba en julio. Para ellas useAuth enseña el "completa tu alta" (CompletarAlta).
export const ensureUserDoc = async (user) => {
  if (cuentaEnBorrado || esCuentaSocial(user)) return;
  const userDocRef = doc(db, "users", user.uid);
  const userDoc = await getDoc(userDocRef);
  if (!userDoc.exists()) {
    await setDoc(userDocRef, {
      profile: {
        email: user.email,
        fullName: user.displayName || 'Compañero/a',
        company: "Supercor",
        store: "Centro sin definir",
        rank: "Personal base",
        section: "Sin especificar"
      },
      // Igual que en el registro: toda cuenta creada desde cero nace desactivada
      // (lo exigen las reglas); un delegado la activará al verificar la afiliación.
      membership: { active: false, createdAt: Date.now() },
      settings: { notifications: true, breakDuration: 15 },
      shifts: [],
      // Cuenta creada desde cero: nace en el modelo mensual, sin migración pendiente.
      shiftsMonthlyMigratedAt: Date.now(),
      activeShift: null,
      workTimeAccumulated: 0,
      isBreakActive: false,
      breakStartTime: null
    });
  }
};

export const resetPassword = async (email) => {
  return await sendPasswordResetEmail(auth, email);
};

/**
 * Cierra la sesión. Si se le pasa el token de push de ESTE dispositivo, lo retira
 * antes del perfil: si no, el móvil seguiría recibiendo las notificaciones de la
 * cuenta que acaba de salir (importante en un dispositivo compartido, y al cambiar
 * de cuenta en el mismo teléfono). Mejor esfuerzo: un fallo aquí no impide salir.
 */
export const logoutUser = async (deviceToken) => {
  if (deviceToken && auth.currentUser) {
    await updateDoc(doc(db, 'users', auth.currentUser.uid), {
      'profile.fcmTokens': arrayRemove(deviceToken)
    }).catch((e) => console.warn('No se pudo retirar el token de este dispositivo:', e?.message));
  }
  return await signOut(auth);
};

export const deleteUserAccount = async () => {
  if (!auth.currentUser) return;
  // El borrado lo hace el SERVIDOR (Admin SDK): elimina perfil, turnos, cuota, peticiones
  // y la cuenta de Auth de forma consistente, sin el fallo "requires-recent-login" ni
  // dejar datos huérfanos. Ver Cloud Function `deleteMyAccount`.
  //
  // A PROPÓSITO sin el callFunction de arriba: esa function declara
  // timeoutSeconds: 300 porque el recursiveDelete de un usuario con años de
  // historial no siempre cabe en menos. Cortar aquí a los 20 s le enseñaría al
  // usuario un error mientras el borrado sigue corriendo y termina bien — peor que
  // no poner tope, porque le haría reintentar algo que ya está hecho.
  // Cuenta de Apple: antes de nada, revocar el acceso (pide confirmar con Apple).
  // Si la persona cancela esa ventana, lanza y el borrado NO empieza.
  await revocarAccesoApple();
  const fn = httpsCallable(functions, 'deleteMyAccount');
  cuentaEnBorrado = true; // ver ensureUserDoc: que no recree el perfil a medio borrar
  try {
    await fn();
    // Cerramos sesión localmente para que la app vuelva al login de inmediato.
    await signOut(auth).catch(() => {});
  } finally {
    // Ya sin sesión (o si el borrado falló y la cuenta sigue viva), la auto-reparación
    // vuelve a hacer falta para el siguiente inicio de sesión.
    cuentaEnBorrado = false;
  }
};

export const saveUserData = async (updates) => {
  if (auth.currentUser) {
    await setDoc(doc(db, "users", auth.currentUser.uid), updates, { merge: true });
  }
};

// --- ANALÍTICA (admin) ---

/**
 * Registra en el perfil, en UNA sola escritura, lo que haya cambiado desde el último
 * snapshot: plataforma (ios/android/web) + versión de la app, y/o el sello de "última
 * actividad" (para contar usuarios activos en los últimos días). Quien llama decide qué
 * incluir en `fields` — así el día que sale una versión nueva, cuando casi todo el mundo
 * dispara a la vez el cambio de versión Y el sello de actividad caducado, es una escritura
 * y no dos. Mejor esfuerzo: si falla, no molesta al usuario.
 */
export const recordAppOpen = async (uid, fields) => {
  try {
    await updateDoc(doc(db, "users", uid), fields);
  } catch (e) {
    console.warn("recordAppOpen:", e?.message);
  }
};

/**
 * Marca que el usuario ha usado el apartado "Fichar" (para medir su uso real). Se llama al
 * iniciar un turno. Mejor esfuerzo: no bloquea el fichaje si falla.
 */
export const markFichado = async (uid) => {
  try {
    await updateDoc(doc(db, "users", uid), {
      "profile.hasFichado": true,
      "profile.lastFichar": Date.now(),
    });
  } catch (e) {
    console.warn("markFichado:", e?.message);
  }
};

/**
 * Cambia la tienda (y opcionalmente empresa/rango) del usuario que llama.
 *
 * ⚠️ Es la ÚNICA vía: firestore.rules ya no deja escribir profile.store desde el
 * cliente, porque de ese campo dependen las noticias de delegado que puedes leer y
 * el censo del delegado. Cambiar de tienda devuelve la cuenta a PENDIENTE, para que
 * la verifique el delegado de la tienda nueva (admin y delegados quedan exentos).
 * Devuelve { success, store, pendiente }.
 */
export const cambiarMiTienda = async ({ store, company, rank } = {}) => {
  return callFunction('cambiarMiTienda', { store, company, rank });
};

// --- DELEGADOS / NOTICIAS / CENSO / ADMIN ANTIGUO ---
// Eliminado del cliente (15-dic-2026), porque ninguna pantalla las llamaba ya:
// fetchAdminStats, subscribeToDelegado, fetchStoreUsers, setUserActiveStatus,
// setUserExpelled, adminDeleteUserAccount, setUserNoticias, fetchCensusCounts,
// getCenso, saveCenso, saveDelegado, fetchAdminOverview, subscribeTokenToNewsTopic,
// subscribeToNews, addNews, deleteNews, subscribeToStoreNews, subscribeToMyStoreNews,
// nuevaNoticiaTiendaRef, addStoreNews y deleteStoreNews. Las callables, las reglas y
// las colecciones siguen en el servidor: la 3.14 de las tiendas las usa. Ver historial git.

// --- LICENCIAS ---
// (La colección `licencias` de Firestore ya no se usa: el contenido de permisos se
// sirve estático desde constants/licenciasData.js. Se eliminaron subscribeToLicencias,
// addLicencia, updateLicencia y deleteLicencia por ser código muerto.)

// --- PETICIONES / EQUIPO ---
// Eliminado (28-jul-2026): el flujo de "pedir día libre" y la callable teamStatus
// (que servía para el límite de responsables y para que el coordinador viera las
// peticiones) se retiraron por completo. No se implementará. La colección `requests`
// se conserva solo por las peticiones que dejaran las builds antiguas; deleteMyAccount
// sigue limpiándola. Ver historial git para el código anterior.

// --- ARENA / COMPETICIÓN ---
// Eliminada del proyecto (17-jul-2026): se quitaron los 31 minijuegos, la vista,
// la función submitArenaScore, las reglas de leaderboards y las dependencias 3D
// (three/@react-three). La colección leaderboards se purgó de Firestore.

// ── Empresas que añade el admin (config/empresas) ────────────────────────────
// Un solo documento con la lista: lo lee cualquiera, también antes de registrarse
// (el desplegable del alta), y solo lo escribe el admin (firestore.rules). Si no se
// puede leer (sin conexión, o reglas aún sin desplegar) se sigue con la lista fija.
const DOC_EMPRESAS = () => doc(db, "config", "empresas");

export const leerEmpresasAnadidas = async () => {
  try {
    const snap = await withTimeout(getDoc(DOC_EMPRESAS()), 8000);
    const lista = snap.exists() ? snap.data().otras : [];
    return Array.isArray(lista) ? lista.filter((n) => typeof n === "string" && n.trim()) : [];
  } catch (e) {
    console.warn("No se pudo leer la lista de empresas:", e?.message);
    return [];
  }
};

/**
 * Añade una empresa a la lista (admin). Si se pasan `uids`, a esos usuarios se les
 * guarda la empresa con el nombre de la lista: quien escribió "mercadona sa" pasa a
 * tener "Mercadona", y deja de salir como pendiente. Van en lotes de 400 (el máximo
 * de un lote de Firestore es 500).
 */
export const anadirEmpresaALista = async (nombre, uids = []) => {
  await setDoc(DOC_EMPRESAS(), { otras: arrayUnion(nombre), actualizado: serverTimestamp() }, { merge: true });
  for (let i = 0; i < uids.length; i += 400) {
    const lote = writeBatch(db);
    uids.slice(i, i + 400).forEach((uid) => lote.update(doc(db, "users", uid), { "profile.company": nombre }));
    await lote.commit();
  }
};

/** Quita una empresa de la lista (admin). Los perfiles que la tienen no se tocan. */
export const quitarEmpresaDeLista = (nombre) =>
  setDoc(DOC_EMPRESAS(), { otras: arrayRemove(nombre), actualizado: serverTimestamp() }, { merge: true });

/**
 * Todos los usuarios, para el modo admin (Usuarios y Empresas). Pasa por la function
 * delegadoListUsers con "__ALL__", que con la marca de admin devuelve a todos con
 * SOLO los campos del panel: los documentos antiguos llevan los turnos dentro y
 * descargarlos enteros desde el móvil serían megas. Hasta 2 minutos: recorre la
 * colección entera.
 */
export const fetchTodosLosUsuarios = async () => {
  const data = await callFunction('delegadoListUsers', { store: '__ALL__' }, 120000);
  return data.users || [];
};

/**
 * Ficha de un usuario para el admin: su documento (perfil completo, con fecha de
 * alta, objetivos a mano y jornada) y sus turnos del año `anio`. firestore.rules
 * solo se lo deja leer al propio usuario y al admin.
 */
export const cargarFichaUsuario = async (uid, anio) => {
  const [snap, meses] = await Promise.all([
    withTimeout(getDoc(doc(db, "users", uid))),
    withTimeout(getDocs(query(
      collection(db, "users", uid, "shiftMonths"),
      where("month", ">=", `${anio}-01`),
      where("month", "<=", `${anio}-12`)
    ))),
  ]);
  if (!snap.exists()) return null;
  const data = snap.data();
  const shifts = [];
  meses.docs.forEach((d) => {
    const { month, days } = d.data() || {};
    if (!month || !days) return;
    Object.keys(days).forEach((dd) => shifts.push({ date: `${month}-${dd}`, ...days[dd] }));
  });
  return {
    uid,
    profile: { ...(data.profile || {}), uid },
    altaEnLaApp: typeof data.membership?.createdAt === 'number' ? data.membership.createdAt : null,
    shifts,
  };
};
