import { useState, useMemo } from 'react';
import { Store, ChevronDown, Building2 } from 'lucide-react';
import { InputGroup } from './UIComponents';
import { COMPANY_RULES, OTHER_COMPANY, isKnownCompany } from '../constants/config';
import { storesForCompany, formatStoreName } from '../constants/stores';

/**
 * Empresa, rango, tienda y fecha de alta de una cuenta nueva. Lo usan el registro
 * con correo (AuthView) y el "completa tu alta" tras entrar con Google o Apple
 * (CompletarAlta). Los valores se leen con FormData del <form> que lo contiene
 * (nombres company, rank, store, companyName, fechaAlta) y los interpreta
 * perfilDesdeFormulario (utils/perfilAlta.js).
 *
 * `otrasEmpresas` viene del padre (useOtrasEmpresas) porque el padre también la
 * necesita al guardar, para escribir el nombre tal y como está en la lista.
 */
export default function CamposEmpresaAlta({ otrasEmpresas }) {
  // Empieza VACÍA a propósito: con "Supercor" preseleccionado, quien no se fijaba
  // se registraba en una empresa que no es la suya (y con ella, en una tienda y un
  // convenio ajenos). Sin valor por defecto, elegir empresa es un acto consciente.
  const [empresa, setEmpresa] = useState('');
  // Empresa de fuera de ANGED: la escribe el usuario.
  const esOtraEmpresa = empresa === OTHER_COMPANY;
  // Solo las empresas de ANGED tienen convenio conocido, y por tanto rango y centro.
  const esANGED = isKnownCompany(empresa);

  const tiendas = useMemo(
    () => [...storesForCompany(empresa)].sort((a, b) => a.name.localeCompare(b.name)),
    [empresa]
  );

  return (
    <>
      {/* El select de EMPRESA se pinta UNA sola vez y es CONTROLADO. Antes había dos
          copias, una en cada rama de un ternario, y ninguna controlada: al elegir
          "Otra empresa" React montaba la otra, que nacía en su primera opción
          ("Supercor") y había que elegir dos veces. La rejilla de dos columnas solo
          se activa cuando hay Rango al lado; el select no se mueve en el árbol. */}
      <div className={esANGED ? 'grid grid-cols-2 gap-2' : ''}>
        <div className="space-y-0.5">
          <label htmlFor="alta-empresa" className="text-[10px] font-black text-marca-700 uppercase ml-1 tracking-tight">Empresa</label>
          <select
            id="alta-empresa"
            name="company"
            value={empresa}
            onChange={(e) => setEmpresa(e.target.value)}
            required
            className="w-full bg-slate-50 border-none p-1.5 rounded-lg text-sm outline-none ring-1 ring-slate-200"
          >
            <option value="" disabled>Selecciona tu empresa...</option>
            {/* Agrupadas porque son muchas: el grupo también dice la verdad de por
                qué unas piden centro y rango y otras no. */}
            <optgroup label="Con convenio en la app">
              {Object.keys(COMPANY_RULES).map((c) => <option key={c} value={c}>{c}</option>)}
            </optgroup>
            <optgroup label="Otras empresas">
              {otrasEmpresas.map((c) => <option key={c} value={c}>{c}</option>)}
              <option value={OTHER_COMPANY}>{OTHER_COMPANY}</option>
            </optgroup>
          </select>
        </div>
        {/* Rango: solo con empresa de ANGED. `key` lo devuelve a vacío al cambiar de
            empresa (los rangos de S. Express no son los de Supercor). Empieza VACÍO
            y es obligatorio: sin la opción vacía el navegador enseñaba "Jefes". */}
        {esANGED && (
          <div className="space-y-0.5">
            <label htmlFor="alta-rango" className="text-[10px] font-black text-marca-700 uppercase ml-1 tracking-tight">Rango</label>
            <select id="alta-rango" key={empresa} name="rank" required defaultValue="" className="w-full bg-slate-50 border-none p-1.5 rounded-lg text-sm outline-none ring-1 ring-slate-200">
              <option value="" disabled>Selecciona tu rango...</option>
              {Object.keys(COMPANY_RULES[empresa] || {}).map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Centro/tienda: igual que el rango, solo para ANGED. El `key` evita enviar
          una tienda de Supercor con la empresa ECI ya seleccionada. */}
      {esANGED && (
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

      {/* Fuera de ANGED: solo el nombre que escriba. Ni rango ni centro. */}
      {esOtraEmpresa && (
        <InputGroup label="Nombre de empresa" name="companyName" maxLength={60} small icon={<Building2 size={14}/>} />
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
