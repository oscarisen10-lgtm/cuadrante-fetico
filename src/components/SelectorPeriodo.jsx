import React, { useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { hapticLight } from '../utils/haptics';

const VISTAS = [
  { vista: 'anio', texto: 'Año' },
  { vista: 'mes', texto: 'Mes' },
  { vista: 'semana', texto: 'Semana' },
];

const NOMBRES = {
  anio: { anterior: 'Año anterior', siguiente: 'Año siguiente', actual: 'Volver a este año' },
  mes: { anterior: 'Mes anterior', siguiente: 'Mes siguiente', actual: 'Volver a este mes' },
  semana: { anterior: 'Semana anterior', siguiente: 'Semana siguiente', actual: 'Volver a esta semana' },
};

const PANEL = {
  background: 'linear-gradient(180deg,#ffffff,#f8f9fb)',
  boxShadow: '0 14px 34px -16px rgba(30,41,59,0.25), inset 0 1.5px 1px rgba(255,255,255,0.9)',
  border: '1px solid rgba(15,23,42,0.05)',
};
const HUECO = {
  background: 'linear-gradient(180deg,#eef0f3,#f6f7f9)',
  boxShadow: 'inset 0 2px 4px rgba(15,23,42,0.1), inset 0 -1px 0 rgba(255,255,255,0.85)',
};
const FLECHA = {
  background: 'linear-gradient(180deg,#ffffff,#eef1f4)',
  boxShadow: '0 4px 10px -4px rgba(15,23,42,0.25), inset 0 1.5px 1px rgba(255,255,255,0.95)',
  border: '1px solid rgba(15,23,42,0.07)',
};

/**
 * SelectorPeriodo — qué año, mes o semana enseña el Resumen. Como en la app nueva
 * (decisión de Óscar, 3-dic-2026): va PLEGADO y solo dice qué periodo es; al tocarlo
 * se despliegan Año / Mes / Semana y las flechas.
 */
export const SelectorPeriodo = React.memo(function SelectorPeriodo({ vista, titulo, actual, puedeAtras, onVista, onMover, onHoy }) {
  const [abierto, setAbierto] = useState(false);
  const nombreVista = VISTAS.find((v) => v.vista === vista)?.texto || '';
  const nombres = NOMBRES[vista];

  return (
    <div data-tour="res-periodo" className="rounded-[2rem] p-4" style={PANEL}>
      <button
        onClick={() => { hapticLight(); setAbierto((a) => !a); }}
        className="w-full flex items-center gap-3 text-left active:opacity-70 transition-opacity"
        aria-expanded={abierto}
        aria-label={`${nombreVista}: ${titulo}. ${abierto ? 'Ocultar el selector' : 'Elegir año, mes o semana'}`}
      >
        <span className="grid place-items-center w-9 h-9 rounded-xl text-marca-800 shrink-0" style={{ background: 'linear-gradient(180deg,#cdeff0,#a3e2e2)', boxShadow: '0 3px 8px rgba(22,162,179,0.25), inset 0 1px 1px rgba(255,255,255,0.7)' }}>
          <CalendarDays size={17} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{nombreVista}</span>
          <span className="block text-base font-black italic uppercase text-marca-700 tracking-wide truncate mt-1 leading-tight">{titulo}</span>
        </span>
        <span className="text-marca-600 shrink-0">{abierto ? <ChevronUp size={22} /> : <ChevronDown size={22} />}</span>
      </button>

      {abierto && (
        <div className="mt-4 flex flex-col gap-3 animate-in fade-in duration-200">
          <div className="flex gap-1.5 p-1.5 rounded-2xl" style={HUECO} role="tablist" aria-label="Periodo del resumen">
            {VISTAS.map(({ vista: v, texto }) => (
              <button
                key={v}
                onClick={() => { hapticLight(); onVista(v); }}
                className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${vista === v ? 'bg-gradient-to-b from-marca-500 to-marca-700 text-white shadow-[0_4px_10px_rgba(22,162,179,0.4)]' : 'text-slate-500'}`}
                role="tab"
                aria-selected={vista === v}
              >
                {texto}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => { hapticLight(); onMover(-1); }}
              disabled={!puedeAtras}
              className={`grid place-items-center w-10 h-10 rounded-xl text-marca-600 shrink-0 active:scale-95 transition-transform ${puedeAtras ? '' : 'opacity-30'}`}
              style={FLECHA}
              aria-label={nombres.anterior}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              onClick={() => { if (!actual) { hapticLight(); onHoy(); } }}
              disabled={actual}
              className="flex-1 min-w-0 text-center px-1"
              aria-label={actual ? titulo : `${titulo}. ${nombres.actual}`}
            >
              <span className="block text-sm font-black italic uppercase text-marca-700 tracking-wide" aria-live="polite">{titulo}</span>
              {!actual && <span className="block text-[11px] font-bold text-marca-600 underline underline-offset-2 mt-0.5">{nombres.actual}</span>}
            </button>
            <button
              onClick={() => { hapticLight(); onMover(1); }}
              className="grid place-items-center w-10 h-10 rounded-xl text-marca-600 shrink-0 active:scale-95 transition-transform"
              style={FLECHA}
              aria-label={nombres.siguiente}
            >
              <ChevronRight size={22} />
            </button>
          </div>
          {!puedeAtras && (
            <p className="text-[10px] font-bold text-slate-400 text-center -mt-1">Con cuenta, el resumen llega hasta 12 meses atrás</p>
          )}
        </div>
      )}
    </div>
  );
});
