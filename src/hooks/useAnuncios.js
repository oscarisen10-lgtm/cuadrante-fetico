import { useEffect, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { tocaAnuncio } from '../utils/anuncios';
import { hayAnuncios, prepararAnuncios, mostrarAnuncio } from '../services/anuncios';

/**
 * Anuncios para quien usa la app SIN CUENTA (con cuenta, «Sin anuncios»).
 *
 * @param {boolean} activo     esta persona ve anuncios
 * @param {boolean} bloqueado  hay algo delante (entrar, tutorial): ahora no
 * @param {string}  ruta       pantalla actual; el anuncio solo sale al cambiarla
 */
export function useAnuncios({ activo, bloqueado, ruta }) {
  const abierta = useRef(null);
  const ultimo = useRef(null);
  const anterior = useRef(ruta);

  // Cuándo se abrió la app.
  useEffect(() => { if (abierta.current === null) abierta.current = Date.now(); }, []);

  useEffect(() => {
    if (activo) prepararAnuncios();
  }, [activo]);

  // Volver a la app cuenta como abrirla: otros 30 s de calma. Los 5 minutos se mantienen.
  useEffect(() => {
    if (!hayAnuncios()) return undefined;
    const escucha = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) abierta.current = Date.now();
    });
    return () => { escucha.then((l) => l.remove()).catch(() => {}); };
  }, []);

  useEffect(() => {
    const desde = anterior.current;
    anterior.current = ruta;
    // '/' es la redirección del arranque, no un cambio de pestaña del usuario.
    if (desde === ruta || desde === '/') return;
    if (!activo || bloqueado) return;
    if (!tocaAnuncio({ ahora: Date.now(), abierta: abierta.current, ultimo: ultimo.current })) return;
    mostrarAnuncio().then((visto) => { if (visto) ultimo.current = Date.now(); });
  }, [ruta, activo, bloqueado]);
}
