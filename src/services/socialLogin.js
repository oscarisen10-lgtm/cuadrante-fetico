// Entrar con Google o Apple (desde el 15-dic-2026).
//
// Ya hubo un "entrar con Google/Apple" que se quitó el 18-jul-2026: iba con
// signInWithPopup, que dentro de la app (WKWebView / WebView de Android) no
// funciona, así que solo servía en la web. Ahora, en el móvil, el inicio de sesión
// lo hace el sistema (plugin @capgo/capacitor-social-login: Google Sign-In en iOS,
// Credential Manager en Android, AuthenticationServices para Apple) y a Firebase
// solo se le pasa el token que devuelve. En la web sigue siendo el popup.
//
// Dónde sale cada botón (decisión de Óscar):
//   Google → iPhone, Android y web.
//   Apple  → SOLO iPhone. En Android y en la web Apple necesitaría un servidor de
//            vuelta (Services ID + URL de retorno) y apenas lo usaría nadie.
//
// OJO, App Store (guía 4.8): si el iPhone ofrece Google, TIENE que ofrecer Apple.
import { Capacitor } from '@capacitor/core';
import {
  GoogleAuthProvider, OAuthProvider, signInWithCredential, signInWithPopup, updateProfile,
} from 'firebase/auth';
import { auth } from '../firebase';

// Identificadores PÚBLICOS de los clientes OAuth de Google del proyecto (no son
// secretos: van dentro de cualquier app que los use). Salen de los archivos de
// Firebase que ya están en el repositorio:
//   web → android/app/google-services.json, oauth_client con client_type 3
//   iOS → ios/App/App/GoogleService-Info.plist, CLIENT_ID
// Si se regeneran esos archivos con otros clientes, hay que cambiarlos aquí (y el
// esquema de URL de Info.plist, que es el CLIENT_ID de iOS al revés).
const GOOGLE_WEB_CLIENT_ID = '484679385374-6pmhfbl9r3h6fam3vugnkqomsregqur3.apps.googleusercontent.com';
const GOOGLE_IOS_CLIENT_ID = '484679385374-h0buc4tfche07r9hjeot277fcvi3tnit.apps.googleusercontent.com';

const plataforma = () => Capacitor.getPlatform();

/** Qué botones enseñar en esta plataforma. */
export const proveedoresSociales = () => ({
  google: true,
  apple: plataforma() === 'ios',
});

// ── Plugin nativo ────────────────────────────────────────────────────────────
// Se carga solo en el móvil y solo al pulsar un botón: en la web no hace falta, y
// así no entra en el arranque de la app.
let plugin = null;
const pluginNativo = async () => {
  if (!plugin) {
    plugin = (async () => {
      const { SocialLogin } = await import('@capgo/capacitor-social-login');
      const ios = plataforma() === 'ios';
      await SocialLogin.initialize({
        google: ios
          ? { iOSClientId: GOOGLE_IOS_CLIENT_ID, iOSServerClientId: GOOGLE_WEB_CLIENT_ID, mode: 'online' }
          // Android: el ID de cliente WEB (no el de Android): es la audiencia del
          // token que luego comprueba Firebase. Sin el paso de "autorización" extra
          // que hace el plugin tras elegir cuenta: solo necesitamos el idToken, y
          // ese paso puede quedarse colgado con la BridgeActivity estándar.
          : { webClientId: GOOGLE_WEB_CLIENT_ID, mode: 'online', skipAuthOnlyAuthorizationAfterSignIn: true },
        // useProperTokenExchange: devuelve el authorizationCode de Apple en su
        // propio campo. Hace falta para revocar el acceso al borrar la cuenta.
        ...(ios ? { apple: { useProperTokenExchange: true } } : {}),
      });
      return SocialLogin;
    })().catch((e) => { plugin = null; throw e; });
  }
  return plugin;
};

// ── Nonce de Apple ───────────────────────────────────────────────────────────
// Firebase exige que el token de Apple lleve un nonce: a Apple se le pasa su
// SHA-256 (en hex) y a Firebase el original, y Firebase comprueba que cuadran.
// Así un token de Apple robado no sirve para entrar en otra app.
const nonceAleatorio = (bytes = 32) => {
  const datos = new Uint8Array(bytes);
  crypto.getRandomValues(datos);
  return Array.from(datos, (b) => b.toString(16).padStart(2, '0')).join('');
};

export const sha256Hex = async (texto) => {
  const datos = new TextEncoder().encode(texto);
  // crypto.subtle solo existe en contextos seguros. capacitor://localhost lo es en
  // iOS, pero si algún día no lo fuera, la versión en JS de abajo hace lo mismo.
  if (globalThis.crypto?.subtle?.digest) {
    const hash = await crypto.subtle.digest('SHA-256', datos);
    return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return sha256HexJs(datos);
};

// SHA-256 (FIPS 180-4) en JS puro: solo es el respaldo de crypto.subtle.
const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];
export const sha256HexJs = (bytes) => {
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const largo = bytes.length;
  const bloques = Math.ceil((largo + 9) / 64);
  const m = new Uint8Array(bloques * 64);
  m.set(bytes);
  m[largo] = 0x80;
  const bits = largo * 8;
  const vista = new DataView(m.buffer);
  vista.setUint32(m.length - 8, Math.floor(bits / 0x100000000));
  vista.setUint32(m.length - 4, bits >>> 0);
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Uint32Array(64);
  for (let i = 0; i < m.length; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = vista.getUint32(i + t * 4);
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + w[t]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    [a, b, c, d, e, f, g, hh].forEach((v, k) => { h[k] = (h[k] + v) >>> 0; });
  }
  return h.map((v) => v.toString(16).padStart(8, '0')).join('');
};

// ── Entrar ───────────────────────────────────────────────────────────────────
// Apple solo da el nombre la PRIMERA vez que alguien autoriza la app, y Firebase
// no lo guarda en la cuenta: se apunta aquí para rellenar el "completa tu alta".
let ultimoNombre = '';
export const nombreDeLaUltimaEntrada = () => ultimoNombre;

/** Entra con Google. Devuelve el UserCredential de Firebase. */
export const entrarConGoogle = async () => {
  ultimoNombre = '';
  if (!Capacitor.isNativePlatform()) {
    const proveedor = new GoogleAuthProvider();
    // Que deje elegir cuenta aunque el navegador tenga una sola abierta.
    proveedor.setCustomParameters({ prompt: 'select_account' });
    return signInWithPopup(auth, proveedor);
  }
  const SocialLogin = await pluginNativo();
  // forcePrompt (iOS): sin él, Google reutiliza en silencio la última cuenta y no
  // habría forma de entrar con otra después de cerrar sesión.
  const res = await SocialLogin.login({ provider: 'google', options: { forcePrompt: true } });
  const idToken = res?.result?.idToken;
  if (!idToken) throw Object.assign(new Error('Google no devolvió el token'), { code: 'social/sin-token' });
  ultimoNombre = res.result?.profile?.name || '';
  return signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
};

/** Entra con Apple (solo iPhone). Devuelve el UserCredential de Firebase. */
export const entrarConApple = async () => {
  ultimoNombre = '';
  const { credencial, nombre } = await pedirCredencialApple();
  ultimoNombre = nombre;
  const res = await signInWithCredential(auth, credencial);
  // Apple da el nombre una sola vez: si Firebase no lo tiene, se le pone ya, para
  // que la próxima vez tampoco haga falta preguntarlo.
  if (nombre && !res.user.displayName) {
    updateProfile(res.user, { displayName: nombre }).catch(() => {});
  }
  return res;
};

const pedirCredencialApple = async () => {
  const SocialLogin = await pluginNativo();
  const nonce = nonceAleatorio();
  const res = await SocialLogin.login({
    provider: 'apple',
    options: { scopes: ['email', 'name'], nonce: await sha256Hex(nonce) },
  });
  const r = res?.result || {};
  if (!r.idToken) throw Object.assign(new Error('Apple no devolvió el token'), { code: 'social/sin-token' });
  const nombre = [r.profile?.givenName, r.profile?.familyName].filter(Boolean).join(' ').trim();
  return {
    credencial: new OAuthProvider('apple.com').credential({ idToken: r.idToken, rawNonce: nonce }),
    nombre,
    codigo: r.authorizationCode || r.accessToken?.token || '',
  };
};

/**
 * Antes de borrar una cuenta de Apple hay que revocar su acceso (App Store, guía
 * 5.1.1(v)): si no, la app seguiría figurando en "Apps que usan Iniciar sesión con
 * Apple" de esa persona. Para eso hace falta un código de autorización RECIENTE,
 * así que se le pide confirmar con Apple otra vez justo antes de borrar.
 *
 * Firebase no tiene esto para JS con código (su revokeAccessToken solo acepta un
 * access token), así que se llama a la misma API que usa el SDK de iOS.
 * Requiere que el proveedor Apple de Firebase tenga configurado el "flujo de
 * código" (Team ID, Key ID y la clave .p8): sin eso, Firebase responde con error.
 *
 * Lanza si la persona CANCELA (el borrado se detiene). Cualquier otro fallo se
 * traga: el borrado de la cuenta tiene que poder hacerse siempre.
 */
export const revocarAccesoApple = async () => {
  const usuario = auth.currentUser;
  if (!usuario || !esCuentaDeApple(usuario) || plataforma() !== 'ios') return;
  let codigo;
  try {
    ({ codigo } = await pedirCredencialApple());
  } catch (e) {
    if (esCancelacion(e)) throw e;
    console.warn('Revocar Apple: no se pudo pedir el código:', e?.message);
    return;
  }
  if (!codigo) return;
  try {
    const idToken = await usuario.getIdToken();
    const clave = import.meta.env.VITE_FIREBASE_API_KEY;
    const r = await fetch(`https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=${encodeURIComponent(clave)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // tokenType 3 = CODE (código de autorización), igual que manda el SDK de iOS.
      body: JSON.stringify({ providerId: 'apple.com', tokenType: 3, token: codigo, idToken }),
    });
    if (!r.ok) console.warn('Revocar Apple: Firebase respondió', r.status);
  } catch (e) {
    console.warn('Revocar Apple falló:', e?.message);
  }
};

// ── Utilidades ───────────────────────────────────────────────────────────────
const PROVEEDORES_SOCIALES = ['google.com', 'apple.com'];

/** ¿Entra esta cuenta con Google o Apple? (aunque además tenga contraseña) */
export const esCuentaSocial = (usuario) =>
  !!usuario?.providerData?.some((p) => PROVEEDORES_SOCIALES.includes(p?.providerId));

export const esCuentaDeApple = (usuario) =>
  !!usuario?.providerData?.some((p) => p?.providerId === 'apple.com');

/** ¿El error es que la persona ha cerrado la ventana de Google/Apple? */
export const esCancelacion = (error) => {
  const texto = `${error?.code || ''} ${error?.message || ''}`;
  return /popup-closed-by-user|cancelled-popup-request|user-cancel|USER_CANCELED|cancel(l)?ed|1001\b/i.test(texto);
};

/** Mensaje en español para un fallo al entrar con Google o Apple. */
export const mensajeErrorSocial = (error) => {
  if (esCancelacion(error)) return '';
  switch (error?.code) {
    case 'auth/account-exists-with-different-credential':
      // Con "una cuenta por correo" (lo normal en Firebase), quien ya tenía cuenta
      // con contraseña y entra con Apple usando el mismo correo cae aquí.
      return 'Ya tienes una cuenta con ese correo. Entra con tu correo y contraseña.';
    case 'auth/popup-blocked':
      return 'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes e inténtalo otra vez.';
    case 'auth/operation-not-allowed':
      // El proveedor no está activado en Firebase → Authentication.
      return 'Este modo de entrar aún no está activado. Usa tu correo y contraseña.';
    case 'auth/network-request-failed':
      return 'Sin conexión. Comprueba tu internet e inténtalo otra vez.';
    case 'auth/user-disabled':
      return 'Esta cuenta ha sido desactivada por el administrador.';
    default:
      // Android sin la huella SHA-1 registrada en Firebase da "[28444] Developer
      // console is not set up correctly" o "[10]": es configuración, no del usuario.
      if (/28444|developer console|\[10\]/i.test(error?.message || '')) {
        return 'Entrar con Google aún no está disponible en este móvil. Usa tu correo y contraseña.';
      }
      return 'No se ha podido entrar. Inténtalo otra vez o usa tu correo y contraseña.';
  }
};
