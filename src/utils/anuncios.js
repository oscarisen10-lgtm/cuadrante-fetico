/**
 * Cuándo toca un anuncio a pantalla completa (decisión de Óscar, 30-dic-2026): a partir
 * de 30 s desde que se abre la app y, después, como mucho uno cada 5 minutos.
 *
 * El anuncio NUNCA salta solo: que toque solo significa que puede salir en el siguiente
 * cambio de pestaña. Un anuncio que aparece mientras se está usando una pantalla
 * incumple las normas de AdMob y de Google Play ("interstitials inesperados") y puede
 * costar la cuenta de anuncios o la retirada de la app. No cambiar a un temporizador.
 */
export const ESPERA_AL_ABRIR = 30 * 1000;
export const ENTRE_ANUNCIOS = 5 * 60 * 1000;

/** `abierta`: cuándo se abrió (o se volvió a) la app. `ultimo`: el anterior anuncio, o null. */
export const tocaAnuncio = ({ ahora, abierta, ultimo }) =>
  ahora - abierta >= ESPERA_AL_ABRIR && (ultimo === null || ahora - ultimo >= ENTRE_ANUNCIOS);
