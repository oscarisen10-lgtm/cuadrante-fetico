import { RefreshCw, AlertTriangle, ChevronRight } from 'lucide-react';
import { LoadingLogo } from '../UIComponents';
import { haceCuanto } from '../../utils/adminUsuarios';
import { PANEL } from './estilos';

// Piezas comunes de las pantallas del modo admin (Usuarios, Empresas y la ficha).

export function CabeceraAdmin({ icono, titulo, subtitulo, onRecargar, cargando }) {
  return (
    <div className="rounded-[2rem] p-5 text-white flex items-center justify-between gap-3" style={{ background: 'linear-gradient(160deg,#6366f1,#4338ca)', boxShadow: '0 14px 30px -14px rgba(67,56,202,0.6), inset 0 1.5px 1px rgba(255,255,255,0.35)' }}>
      <div className="flex items-center gap-3 min-w-0">
        <span className="grid place-items-center w-10 h-10 rounded-2xl shrink-0" style={{ background: 'rgba(255,255,255,0.18)' }}>{icono}</span>
        <div className="min-w-0">
          <h2 className="text-base font-black uppercase italic tracking-wider leading-none">{titulo}</h2>
          {subtitulo && <p className="text-[10px] font-bold uppercase tracking-widest text-white/70 mt-1.5 truncate">{subtitulo}</p>}
        </div>
      </div>
      {onRecargar && (
        <button onClick={onRecargar} disabled={cargando} aria-label="Recargar" className="btn3d p-2.5 rounded-xl shrink-0 disabled:opacity-50" style={{ background: 'rgba(255,255,255,0.18)' }}>
          <RefreshCw size={16} className={cargando ? 'animate-spin' : ''} />
        </button>
      )}
    </div>
  );
}

export function Contador({ etiqueta, valor, detalle, testId }) {
  return (
    <div data-testid={testId} className="rounded-3xl p-4 flex flex-col gap-1.5" style={PANEL}>
      <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 leading-tight">{etiqueta}</span>
      <span className="text-2xl font-black tracking-tighter leading-none text-indigo-700">{valor ?? '—'}</span>
      {detalle && <span className="text-[10px] font-bold text-slate-500 leading-snug">{detalle}</span>}
    </div>
  );
}

/** Carga inicial y errores de la lista de usuarios. null cuando ya hay datos. */
export function EstadoLista({ usuarios, cargando, error, onRecargar }) {
  if (usuarios) return null;
  if (error) {
    return (
      <div className="rounded-3xl p-4 bg-red-50 border border-red-200 flex flex-col gap-2" role="alert">
        <p className="text-xs font-bold text-red-700 flex items-center gap-2"><AlertTriangle size={14} /> No se pudo cargar la lista</p>
        <p className="text-[11px] text-red-600/80">{error}</p>
        <button onClick={onRecargar} className="self-start text-[10px] font-black uppercase tracking-widest text-red-700 underline">Reintentar</button>
      </div>
    );
  }
  if (cargando) return <div className="py-10 flex justify-center"><LoadingLogo label="Cargando usuarios..." /></div>;
  return null;
}

/** Fila de un usuario que abre su ficha. */
export function FilaUsuario({ usuario, onAbrir, conEmpresa = true }) {
  const donde = [conEmpresa ? usuario.company : null, usuario.store && usuario.store !== 'Sin tienda' ? usuario.store : null]
    .filter(Boolean).join(' · ');
  return (
    <button onClick={() => onAbrir(usuario.uid)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-slate-50 text-left">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-slate-800 truncate">{usuario.fullName}</p>
        <p className="text-[10px] text-slate-500 truncate">{donde || usuario.email}</p>
      </div>
      <span className="text-[9px] font-bold uppercase tracking-tight text-slate-400 shrink-0">{haceCuanto(usuario.lastActiveAt)}</span>
      <ChevronRight size={14} className="text-slate-300 shrink-0" />
    </button>
  );
}
