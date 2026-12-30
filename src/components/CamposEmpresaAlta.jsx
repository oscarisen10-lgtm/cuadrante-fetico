import { useState, useMemo } from 'react';
import { Store, ChevronDown, Building2, CheckCircle2 } from 'lucide-react';
import { InputGroup } from './UIComponents';
import { SugerenciaEmpresa } from './SugerenciaEmpresa';
import { COMPANY_RULES } from '../constants/config';
import { storesForCompany, formatStoreName } from '../constants/stores';
import { reconocerEmpresa, sugerirEmpresa, nombreVisibleEmpresa } from '../utils/reconocerEmpresa';

/**
 * Empresa, rango, tienda y fecha de alta de una cuenta nueva. Lo usan el registro
 * con correo (AuthView) y el "completa tu alta" tras entrar con Google o Apple
 * (CompletarAlta). Los valores se leen con FormData del <form> que lo contiene
 * (nombres companyName, companyConfirmada, rank, store, fechaAlta) y los interpreta
 * perfilDesdeFormulario (utils/perfilAlta.js).
 *
 * La empresa SE ESCRIBE: no se enseña ninguna lista (decisión de Óscar, 30-dic-2026).
 * Si es una de las que tienen convenio en la app, aparecen su rango y su tienda.
 */
export default function CamposEmpresaAlta() {
  const [escrita, setEscrita] = useState('');
  // Texto con el que salió del campo: la pregunta "¿Querías decir…?" espera a que
  // termine, porque a medio escribir "Supercor" ya se parece a "Superco".
  const [revisada, setRevisada] = useState(null);
  const [confirmada, setConfirmada] = useState(null); // texto al que dijo "No, es otra"

  const empresa = reconocerEmpresa(escrita);
  const sugerida = revisada === escrita && confirmada !== escrita ? sugerirEmpresa(escrita) : null;

  const tiendas = useMemo(
    () => (empresa ? [...storesForCompany(empresa)].sort((a, b) => a.name.localeCompare(b.name)) : []),
    [empresa]
  );

  return (
    <>
      <InputGroup
        label="¿En qué empresa trabajas?" name="companyName" maxLength={60} small icon={<Building2 size={14}/>}
        value={escrita}
        placeholder="Escribe el nombre"
        autoComplete="organization"
        onChange={(e) => setEscrita(e.target.value)}
        onBlur={() => setRevisada(escrita)}
        onKeyDown={(e) => { if (e.key === 'Enter') setRevisada(escrita); }}
      />
      <input type="hidden" name="companyConfirmada" value={confirmada === escrita ? '1' : ''} />
      {sugerida && (
        <SugerenciaEmpresa
          empresa={sugerida}
          onSi={() => setEscrita(nombreVisibleEmpresa(sugerida))}
          onNo={() => setConfirmada(escrita)}
        />
      )}

      {/* Rango: solo con convenio conocido. `key` lo devuelve a vacío al cambiar de
          empresa (los rangos de S. Express no son los de Supercor). Empieza VACÍO y es
          obligatorio: sin la opción vacía el navegador enseñaba "Jefes". */}
      {empresa && (
        <>
          <p data-testid="empresa-reconocida" role="status" className="text-[11px] text-marca-700 font-bold ml-1 leading-snug flex items-center gap-1.5">
            <CheckCircle2 size={14} className="shrink-0" /> Conocemos tu convenio: elige tu rango y tu tienda.
          </p>
          <div className="space-y-0.5">
            <label htmlFor="alta-rango" className="text-[10px] font-black text-marca-700 uppercase ml-1 tracking-tight">Rango</label>
            <select id="alta-rango" key={empresa} name="rank" required defaultValue="" className="w-full bg-slate-50 border-none p-1.5 rounded-lg text-sm outline-none ring-1 ring-slate-200">
              <option value="" disabled>Selecciona tu rango...</option>
              {Object.keys(COMPANY_RULES[empresa]).map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
        </>
      )}

      {/* Centro/tienda: igual que el rango. El `key` evita enviar
          una tienda de Supercor con la empresa ECI ya seleccionada. */}
      {empresa && (
        <div className="space-y-0.5">
          <label htmlFor="alta-tienda" className="text-[10px] font-black text-marca-700 uppercase ml-1 tracking-tight flex items-center gap-1">
            <Store size={10}/> Centro / Tienda
          </label>
          <div className="relative">
            <select
              id="alta-tienda"
              key={empresa}
              name="store"
              className="w-full bg-slate-50 border-none p-1.5 pr-8 rounded-lg text-sm outline-none ring-1 ring-slate-200 appearance-none font-medium"
              defaultValue=""
              required
            >
              <option value="" disabled>Selecciona tu tienda...</option>
              {tiendas.map((s) => (
                <option key={s.name} value={s.name}>{formatStoreName(s.name)}</option>
              ))}
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <ChevronDown size={14} />
            </div>
          </div>
        </div>
      )}

      {/* Opcional: sin fecha se asume año completo — paga extra entera y objetivos
          del convenio sin recortar. Solo cambia algo para las altas recientes. */}
      <div className="space-y-1.5 flex flex-col">
        <label htmlFor="input-fechaAlta" className="text-xs font-black text-marca-600 uppercase ml-1 tracking-tight">
          Fecha de alta en la empresa
        </label>
        <input
          id="input-fechaAlta" name="fechaAlta" type="date"
          max={new Date().toISOString().slice(0, 10)}
          className="w-full px-3 border-none p-3 text-sm rounded-2xl outline-none text-slate-800 leading-none transition-all ring-1 ring-slate-200/80 shadow-[inset_0_2px_4px_rgba(15,23,42,0.07)] focus:ring-2 focus:ring-marca-500"
          style={{ background: 'linear-gradient(180deg,#f6f7f9,#eef0f3)' }}
        />
        <span className="text-[11px] text-slate-500 font-medium ml-1 leading-snug">
          Opcional. Ajusta tus objetivos del año y tus pagas de verano y navidad si entraste a mitad de año.
        </span>
      </div>
    </>
  );
}
