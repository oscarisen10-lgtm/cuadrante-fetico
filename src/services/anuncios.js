import { Capacitor } from '@capacitor/core';

/**
 * AdMob (solo Android por ahora; en iPhone y web no hay anuncios).
 *
 * Anuncios REALES desde el 30-dic-2026 (Óscar: alta en Hacienda hecha). ⚠️ Nadie debe
 * tocar sus propios anuncios: AdMob bloquea la cuenta. Probar en el emulador, que
 * Google trata como dispositivo de prueba. Ojo: ahí la librería pide el bloque real aunque
 * `DE_PRUEBA` sea true; para forzar un anuncio de ejemplo hay que poner el bloque de
 * prueba de Google (ca-app-pub-3940256099942544/1033173712) un momento.
 */
const BLOQUE_PANTALLA_COMPLETA = 'ca-app-pub-8874717205843766/8902879069';
const DE_PRUEBA = false;

export const hayAnuncios = () => Capacitor.getPlatform() === 'android';

let arranque = null;      // promesa de la puesta en marcha (consentimiento + SDK)
let admob = null;         // { AdMob } ya en marcha. Nunca se resuelve una promesa con el
                          // plugin suelto: su proxy respondería a `then` y colgaría.
let cargado = false;
let cargando = false;
let privacidadObligatoria = false;

const cargar = async () => {
  if (!admob || cargado || cargando) return;
  cargando = true;
  try {
    await admob.AdMob.prepareInterstitial({ adId: BLOQUE_PANTALLA_COMPLETA, isTesting: DE_PRUEBA });
    cargado = true;
  } catch (e) {
    console.warn('Anuncio sin cargar:', e?.message || e); // se reintenta en el siguiente cambio de pestaña
  }
  cargando = false;
};

/** Pide el consentimiento que exige Europa, arranca AdMob y deja un anuncio cargado. */
export const prepararAnuncios = () => {
  if (!hayAnuncios()) return Promise.resolve();
  if (!arranque) {
    arranque = (async () => {
      const { AdMob, InterstitialAdPluginEvents } = await import('@capacitor-community/admob');
      let info = await AdMob.requestConsentInfo();
      if (info.status === 'REQUIRED' && info.isConsentFormAvailable) info = await AdMob.showConsentForm();
      privacidadObligatoria = info.privacyOptionsRequirementStatus === 'REQUIRED';
      if (!info.canRequestAds) { arranque = null; return; }
      await AdMob.initialize();
      await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => { cargar(); });
      admob = { AdMob };
      await cargar();
    })().catch((e) => {
      console.warn('Anuncios sin arrancar:', e?.message || e);
      arranque = null;
    });
  }
  return arranque;
};

/** Enseña el anuncio si hay uno cargado. Devuelve si se ha enseñado. */
export const mostrarAnuncio = async () => {
  // Si no llegó a arrancar (p. ej. se abrió sin conexión), se reintenta ahora.
  if (!admob) { prepararAnuncios(); return false; }
  if (!cargado) { cargar(); return false; }
  cargado = false;
  try {
    await admob.AdMob.showInterstitial();
    return true;
  } catch (e) {
    console.warn('Anuncio sin mostrar:', e?.message || e); // p. ej. caducado: se pide otro
    cargar();
    return false;
  }
};

/** ¿Hay que ofrecer en Ajustes cambiar el consentimiento de anuncios? */
export const hayOpcionesDePrivacidad = async () => {
  await prepararAnuncios();
  return privacidadObligatoria;
};

export const abrirOpcionesDePrivacidad = async () => {
  const { AdMob } = await import('@capacitor-community/admob');
  await AdMob.showPrivacyOptionsForm();
};
