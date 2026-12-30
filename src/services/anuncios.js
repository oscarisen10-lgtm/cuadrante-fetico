import { Capacitor } from '@capacitor/core';

/**
 * AdMob (solo Android por ahora; en iPhone y web no hay anuncios).
 *
 * El bloque es el REAL de Óscar, pero con `DE_PRUEBA` la librería pide en su lugar el
 * anuncio de ejemplo de Google: no se gana nada y no hay riesgo de que la cuenta se
 * bloquee por tocar anuncios propios al probar. Pasa a false solo cuando Óscar tenga
 * el alta en Hacienda y lo diga.
 */
const BLOQUE_PANTALLA_COMPLETA = 'ca-app-pub-8874717205843766/8902879069';
const DE_PRUEBA = true;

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
  if (!admob || !cargado) { cargar(); return false; }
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
