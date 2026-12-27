import { useEffect, useState } from 'react';
import { contarInteres } from '../../services/interes';
import { PANEL } from './estilos';

const Dato = ({ etiqueta, valor }) => (
  <div className="flex-1 min-w-0 text-center">
    <p className="text-xl font-black tracking-tighter leading-none text-indigo-700">{valor}</p>
    <p className="text-[10px] font-bold text-slate-500 leading-tight mt-1.5">{etiqueta}</p>
  </div>
);

/**
 * InteresPlanes — modo admin: cuánta gente ha visto los planes y qué ha elegido. No es
 * gente que pague: hoy no se cobra nada. `recargas` cambia al pulsar Recargar.
 */
export function InteresPlanes({ recargas }) {
  const [cuenta, setCuenta] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let vivo = true;
    contarInteres()
      .then((c) => { if (vivo) { setCuenta(c); setError(false); } })
      .catch((e) => {
        console.warn('No se pudo contar el interés por los planes:', e?.message);
        if (vivo) setError(true);
      });
    return () => { vivo = false; };
  }, [recargas]);

  return (
    <div data-testid="admin-interes" className="rounded-3xl p-4 flex flex-col gap-3" style={PANEL}>
      <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 leading-tight">¿Pagarían la suscripción?</span>
      {error && <p className="text-[11px] font-bold text-red-700" role="alert">No se pudo cargar. Pulsa recargar.</p>}
      {!error && (
        <div className="flex gap-2">
          <Dato etiqueta="Lo han visto" valor={cuenta?.vistos ?? '—'} />
          <Dato etiqueta="Anual" valor={cuenta?.anual ?? '—'} />
          <Dato etiqueta="Mensual" valor={cuenta?.mensual ?? '—'} />
          <Dato etiqueta="Ahora no" valor={cuenta?.no ?? '—'} />
        </div>
      )}
      <p className="text-[10px] text-slate-500 leading-snug">Nadie paga todavía: es el plan que han elegido. Quien solo cierra la pantalla cuenta como visto.</p>
    </div>
  );
}
