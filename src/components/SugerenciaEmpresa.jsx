import { nombreVisibleEmpresa } from '../utils/reconocerEmpresa';

/**
 * "¿Querías decir Supercor?" — sale cuando lo escrito se parece a una empresa con
 * convenio pero no lo es. Lo usan el alta (fondo claro) y Ajustes (fondo oscuro).
 */
export function SugerenciaEmpresa({ empresa, onSi, onNo, oscuro = false }) {
  return (
    <div data-testid="sugerencia-empresa" role="status" className={`rounded-xl p-3 flex flex-col gap-2 ${oscuro ? 'bg-amber-400/10 border border-amber-300/30' : 'bg-amber-50 border border-amber-200'}`}>
      <p className={`text-xs font-bold leading-snug ${oscuro ? 'text-amber-100' : 'text-amber-900'}`}>
        ¿Querías decir {nombreVisibleEmpresa(empresa)}?
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={onSi} className="flex-1 py-2 rounded-lg text-[11px] font-black uppercase bg-marca-600 text-white">Sí</button>
        <button type="button" onClick={onNo} className={`flex-1 py-2 rounded-lg text-[11px] font-black uppercase ${oscuro ? 'bg-white/10 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>No, es otra</button>
      </div>
    </div>
  );
}
