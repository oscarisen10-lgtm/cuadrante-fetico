import React from 'react';
import { Cloud, CloudOff, Check } from 'lucide-react';
import { hapticLight } from '../utils/haptics';
import { isAdminUser } from '../constants/config';
import { VENTAJAS_SUSCRIPCION, planElegido, promoVigente, textoCuenta } from '../utils/suscripcion';

const PANEL = {
  background: 'linear-gradient(180deg,#ffffff,#f8f9fb)',
  boxShadow: '0 14px 34px -16px rgba(30,41,59,0.25), inset 0 1.5px 1px rgba(255,255,255,0.9)',
  border: '1px solid rgba(15,23,42,0.05)',
};
const ICONO = {
  background: 'linear-gradient(180deg,#3ec0c4,#16a2b3)',
  boxShadow: '0 4px 10px rgba(22,162,179,0.4), inset 0 1px 1px rgba(255,255,255,0.5)',
};
const BOTON = {
  background: 'linear-gradient(180deg,#3ec0c4,#16a2b3 58%,#0e7f8f)',
  boxShadow: '0 6px 14px rgba(22,162,179,0.4), inset 0 1.5px 1px rgba(255,255,255,0.45)',
};

const Cabecera = ({ icono, titulo, texto }) => (
  <div className="flex items-center gap-3">
    <span className="grid place-items-center w-10 h-10 rounded-xl text-white shrink-0" style={ICONO}>{icono}</span>
    <div className="min-w-0 flex-1">
      <h3 className="text-sm font-black text-slate-800 uppercase italic tracking-widest leading-none">{titulo}</h3>
      <p className="text-[11px] text-slate-500 font-medium mt-1.5 leading-snug truncate">{texto}</p>
    </div>
  </div>
);

/**
 * CuentaCard — arriba del todo en Ajustes. Sin cuenta: qué se guarda dónde y qué
 * da la cuenta, con los botones para crearla o entrar. Con cuenta: el correo y el plan
 * que ha elegido (ver utils/suscripcion). Sin botón de salir: ya está el de la
 * cabecera, siempre a mano (Óscar, 15-dic-2026).
 */
export const CuentaCard = React.memo(function CuentaCard({ user, onCuenta }) {
  if (user?.isGuest) {
    return (
      <div data-tour="set-cuenta" className="rounded-[2rem] p-5" style={PANEL}>
        <div className="mb-4">
          <Cabecera icono={<CloudOff size={18} />} titulo="Sin cuenta" texto="Lo que apuntas se guarda solo en este móvil." />
        </div>
        <div className="rounded-2xl bg-marca-50 border border-marca-200 p-3.5 mb-4">
          <p className="text-[9px] font-black text-marca-800 uppercase tracking-widest leading-none mb-2.5">Con una cuenta</p>
          <ul className="space-y-1.5">
            {VENTAJAS_SUSCRIPCION.map((v) => (
              <li key={v} className="flex gap-2 text-[12px] text-slate-600 font-medium leading-snug">
                <Check size={14} className="text-marca-600 shrink-0 mt-0.5" aria-hidden="true" />{v}
              </li>
            ))}
          </ul>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-3">
            Ahora no se cobra nada
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { hapticLight(); onCuenta?.('registro'); }}
            className="btn3d flex-1 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest"
            style={BOTON}
          >
            Crear cuenta
          </button>
          <button
            onClick={() => { hapticLight(); onCuenta?.('entrar'); }}
            className="flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-marca-700 bg-white border border-marca-200 active:scale-95 transition-transform"
          >
            Ya tengo cuenta
          </button>
        </div>
      </div>
    );
  }

  const esAdmin = isAdminUser(user);
  return (
    <div className="rounded-[2rem] p-5" style={PANEL}>
      <Cabecera icono={<Cloud size={18} />} titulo="Mi cuenta" texto={user?.email} />
      <p className="text-[11px] text-slate-500 font-medium leading-snug mt-3">Tus datos se guardan en la nube y los ves en cualquier móvil donde entres.</p>
      <p className="text-[11px] text-marca-800 font-bold leading-snug mt-2">{textoCuenta({ respuesta: user?.interesPlan, esAdmin })}</p>
      {promoVigente() && (
        <button
          onClick={() => { hapticLight(); onCuenta?.('planes'); }}
          className="btn3d w-full mt-4 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest"
          style={BOTON}
        >
          {planElegido(user?.interesPlan) ? 'Ver mi plan' : 'Ver planes'}
        </button>
      )}
    </div>
  );
});
