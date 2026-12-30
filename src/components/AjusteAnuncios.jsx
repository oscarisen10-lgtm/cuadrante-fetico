import { useEffect, useState } from 'react';
import { hayOpcionesDePrivacidad, abrirOpcionesDePrivacidad } from '../services/anuncios';
import { toast } from '../services/toastBus';

/**
 * En Ajustes, sin cuenta: volver a abrir el permiso de anuncios. Europa exige poder
 * cambiarlo; Google dice cuándo toca ofrecerlo y, si no, no se pinta nada.
 */
export function AjusteAnuncios() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let vivo = true;
    hayOpcionesDePrivacidad().then((si) => { if (vivo) setVisible(si); });
    return () => { vivo = false; };
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={() => abrirOpcionesDePrivacidad().catch(() => toast('No se han podido abrir las opciones.', 'error'))}
      className="w-full text-left bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-4 rounded-2xl border border-white/10 text-xs font-bold text-white uppercase"
    >
      Privacidad de los anuncios
    </button>
  );
}
