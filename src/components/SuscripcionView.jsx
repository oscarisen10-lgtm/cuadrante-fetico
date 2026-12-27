import { useEffect, useState } from 'react';
import { X, Check, Gift } from 'lucide-react';
import { URL_PRIVACIDAD, URL_CONDICIONES } from '../constants/config';
import { AHORA_NO, PLANES, VENTAJAS_SUSCRIPCION, planElegido } from '../utils/suscripcion';
import { guardarInteres, marcarPlanesVistos } from '../services/interes';
import { toast } from '../services/toastBus';
import { hapticLight } from '../utils/haptics';
import appLogo from '../../icons/icon-192.webp';

const BOTON = {
  background: 'linear-gradient(180deg,#3ec0c4,#16a2b3 58%,#0e7f8f)',
  boxShadow: '0 6px 14px rgba(22,162,179,0.4), inset 0 1.5px 1px rgba(255,255,255,0.45)',
};

/** Tras elegir un plan: el regalo de 2027. */
function Regalo({ plan, onClose }) {
  return (
    <div className="p-6 text-center overflow-y-auto scrollbar-hide" data-testid="regalo-2027">
      <span className="mx-auto mb-4 grid place-items-center w-16 h-16 rounded-full text-white" aria-hidden="true" style={BOTON}><Gift size={30} /></span>
      <h2 className="text-lg font-black text-slate-800 uppercase italic leading-tight tracking-tight">¡Te lo regalamos!</h2>
      <p className="text-[14px] text-slate-700 font-bold leading-snug mt-3">Tienes el plan {plan.nombre.toLowerCase()} gratis todo 2027.</p>
      <p className="text-[12px] text-slate-500 font-medium leading-snug mt-3 mb-6">
        No te pedimos tarjeta ni se te cobrará solo después. Si algún día hay que pagar, te avisaremos antes y decidirás tú.
      </p>
      <button type="button" onClick={onClose} className="btn3d w-full text-white py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest" style={BOTON}>¡Genial!</button>
    </div>
  );
}

/**
 * SuscripcionView — los planes con su precio PREVISTO. No cobra: al elegir uno sale el
 * regalo de 2027 y se apunta la elección (ver utils/suscripcion). Se abre encima de la
 * app: sola la primera vez que se entra con cuenta, y siempre desde Ajustes.
 *
 * `soloVer` (el admin): se ve igual, pero no se apunta nada.
 */
export default function SuscripcionView({ uid, respuesta, soloVer = false, onClose }) {
  const [elegido, setElegido] = useState(PLANES[0].id);
  const [aceptado, setAceptado] = useState(() => planElegido(respuesta));

  useEffect(() => {
    if (!soloVer) marcarPlanesVistos(uid);
  }, [uid, soloVer]);

  const quieroEste = () => {
    hapticLight();
    if (!soloVer) guardarInteres(uid, elegido);
    setAceptado(planElegido(elegido));
  };

  const ahoraNo = () => {
    hapticLight();
    if (!soloVer) guardarInteres(uid, AHORA_NO);
    toast('Sin problema: sigues con todo, gratis durante 2027.', 'success');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[130] flex flex-col items-center justify-center p-4 font-sans overflow-hidden text-slate-800 animate-in fade-in" role="dialog" aria-modal="true" aria-label="Planes" style={{ background: 'radial-gradient(120% 90% at 50% -10%, #ecf9f8 0%, #cdeff0 50%, #a3e2e2 100%)' }}>
      <div className="relative w-full max-w-sm rounded-[2rem] flex flex-col max-h-[95vh] overflow-hidden" style={{ background: '#ffffff', boxShadow: '0 30px 70px -20px rgba(8,80,92,0.45), inset 0 1.5px 1px rgba(255,255,255,0.9)', border: '1px solid rgba(31,175,187,0.15)' }}>
        <div className="p-5 text-center text-white shrink-0 relative overflow-hidden" style={{ background: 'linear-gradient(160deg,#1fafbb,#16a2b3 55%,#0e7f8f)' }}>
          <button type="button" onClick={onClose} className="absolute top-3 right-3 z-10 p-2 rounded-full bg-white/15 text-white active:scale-90 transition-transform" aria-label="Cerrar"><X size={18} /></button>
          <div className="relative w-12 h-12 rounded-2xl mx-auto mb-2 overflow-hidden" style={{ background: 'linear-gradient(180deg,#fff,#e6f2f2)', boxShadow: '0 6px 14px rgba(0,0,0,0.2)' }}>
            <img src={appLogo} alt="" className="w-full h-full object-cover" />
          </div>
          <h1 className="relative text-lg font-black italic uppercase tracking-tight leading-none">Mi Cuadrante</h1>
          <p className="relative text-marca-100 text-[9px] uppercase font-bold tracking-[0.25em] mt-1.5">{aceptado ? 'Tu plan' : 'Elige tu plan'}</p>
        </div>

        {aceptado ? <Regalo plan={aceptado} onClose={onClose} /> : (
          <div className="p-4 space-y-3 overflow-y-auto scrollbar-hide">
            <ul className="space-y-1.5 px-1">
              {VENTAJAS_SUSCRIPCION.map((v) => (
                <li key={v} className="flex gap-2 text-[12px] text-slate-600 font-medium leading-snug">
                  <Check size={14} className="text-marca-600 shrink-0 mt-0.5" aria-hidden="true" />{v}
                </li>
              ))}
            </ul>

            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1 pt-1">Precio previsto</p>
            <div className="space-y-2" role="radiogroup" aria-label="Planes">
              {PLANES.map((p) => {
                const activo = p.id === elegido;
                return (
                  <button
                    key={p.id} type="button" role="radio" aria-checked={activo}
                    onClick={() => { hapticLight(); setElegido(p.id); }}
                    className={`w-full text-left rounded-2xl p-3.5 border-2 transition-colors ${activo ? 'border-marca-500 bg-marca-50' : 'border-slate-200 bg-white'}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-slate-800 uppercase italic">{p.nombre}</span>
                      <span className="text-sm font-black text-slate-800">{p.precio} <span className="text-[11px] font-bold text-slate-500">{p.por}</span></span>
                    </span>
                    {p.nota && <span className="inline-block mt-1.5 text-[10px] font-black uppercase tracking-wider text-marca-800 bg-marca-100 rounded-full px-2 py-0.5">{p.nota}</span>}
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-600 font-medium leading-snug px-1">
              <b>Ahora no se cobra nada</b> ni te pedimos tarjeta. Elijas lo que elijas, tus días y tu nube siguen igual. Tu elección nos ayuda a preparar la suscripción.
            </p>

            <button type="button" onClick={quieroEste} className="btn3d w-full text-white py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest" style={BOTON}>Quiero este plan</button>
            <button type="button" onClick={ahoraNo} className="w-full text-center text-[11px] font-black py-2 uppercase tracking-wider text-slate-500 hover:text-slate-700">Ahora no</button>

            <p className="text-center text-[10px] text-slate-500 font-bold pb-1">
              <a href={URL_CONDICIONES} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Condiciones de uso</a>
              {' · '}
              <a href={URL_PRIVACIDAD} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Privacidad</a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
