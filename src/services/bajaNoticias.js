// Baja de los avisos de noticias (versión 3.15).
//
// Las noticias se quitaron de la app el 15-dic-2026, pero la suscripción que hacían la
// 3.14 y anteriores vive en Firebase Messaging, no en la app: sobrevive a la
// actualización, y al móvil le seguirían llegando avisos de noticias que ya no se
// pueden abrir. Se borra el registro del móvil entero (deleteInstance) en vez de la
// suscripción suelta porque en iOS darse de baja de un topic exige el token de APNs,
// y la app ya no lo pide.
//
// Una sola vez por móvil. Si falla (sin conexión), se reintenta en la próxima apertura.
// Los recordatorios de la Agenda no dependen de esto: son notificaciones locales.
//
// Por ahora SOLO en Android: la primera 3.15.0 (build 203) no abría en el iPhone y,
// mientras no se sepa la causa segura, ahí no se añade nada nativo nuevo al arranque.
import { Capacitor } from '@capacitor/core';

const CLAVE = 'bajaNoticiasHecha';

export const darDeBajaNoticias = async () => {
  if (Capacitor.getPlatform() !== 'android') return false;
  try {
    if (localStorage.getItem(CLAVE)) return false;
    const { FCM } = await import('@capacitor-community/fcm');
    await FCM.deleteInstance();
    localStorage.setItem(CLAVE, '1');
    return true;
  } catch (e) {
    console.warn('No se pudo dar de baja de las noticias:', e?.message);
    return false;
  }
};
