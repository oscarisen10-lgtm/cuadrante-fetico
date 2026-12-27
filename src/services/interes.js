import { collection, doc, getCountFromServer, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../firebase';
import { AHORA_NO, PLANES } from '../utils/suscripcion';

/**
 * Interés por la suscripción (27-dic-2026): users/{uid}.interes = { visto, respuesta, en }.
 * Va dentro del documento del usuario para que se borre con la cuenta y no haga falta
 * tocar ni las reglas ni las functions.
 *
 * Mejor esfuerzo: es un recuento, y un fallo no debe estropearle nada al usuario. Sin
 * conexión, Firestore guarda la escritura y la envía al volver.
 */
const escribir = (uid, campos) =>
  updateDoc(doc(db, 'users', uid), campos).catch((e) => console.warn('interes:', e?.message));

export const marcarPlanesVistos = (uid) => escribir(uid, { 'interes.visto': Date.now() });

/** `respuesta`: 'anual', 'mensual' o 'no'. */
export const guardarInteres = (uid, respuesta) =>
  escribir(uid, { 'interes.respuesta': respuesta, 'interes.en': Date.now() });

/** Recuento para el admin (las reglas solo se lo dejan a él): { vistos, anual, mensual, no }. */
export const contarInteres = async () => {
  const usuarios = collection(db, 'users');
  const contar = async (filtro) => (await getCountFromServer(query(usuarios, filtro))).data().count;
  const respuestas = [...PLANES.map((p) => p.id), AHORA_NO];
  const [vistos, ...porRespuesta] = await Promise.all([
    contar(where('interes.visto', '>', 0)),
    ...respuestas.map((r) => contar(where('interes.respuesta', '==', r))),
  ]);
  return { vistos, ...Object.fromEntries(respuestas.map((r, i) => [r, porRespuesta[i]])) };
};
