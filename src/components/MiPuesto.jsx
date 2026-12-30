import { useState } from 'react';
import { Store, ChevronDown } from 'lucide-react';
import { COMPANY_RULES, hasKnownConvenio, OTHER_COMPANY, isKnownCompany, buscarEnLista, limpiarNombreEmpresa } from '../constants/config';
import { useOtrasEmpresas } from '../hooks/useOtrasEmpresas';
import { storesForCompany, formatStoreName } from '../constants/stores';
import { cambiarMiTienda } from '../services/firebaseService';
import { toast } from '../services/toastBus';
import { reconocerEmpresa, sugerirEmpresa, nombreVisibleEmpresa } from '../utils/reconocerEmpresa';
import { SugerenciaEmpresa } from './SugerenciaEmpresa';

/**
 * MiPuesto — en Ajustes, con cuenta: empresa, rango, tienda y sección.
 *
 * La empresa se ESCRIBE, sin enseñar ninguna lista (decisión de Óscar, 30-dic-2026). Si
 * es una de las que tienen convenio en la app salen el resto de campos; si no, solo el
 * nombre: ni rango ni tienda calcularían nada.
 */
export function MiPuesto({ user, saveToCloud, applyProfileLocally }) {
  const esOtraEmpresa = !hasKnownConvenio(user);
  const currentCompany = user?.company || "Supercor";
  // Sin respaldo: vacío pinta "Selecciona tu rango...", que dice la verdad de lo guardado.
  const currentRank = user?.rank || "";
  const currentStore = user?.store || "";
  const otrasEmpresas = useOtrasEmpresas();
  const sortedStores = [...storesForCompany(currentCompany)].sort((a, b) => a.name.localeCompare(b.name));
  const guardada = user?.company === OTHER_COMPANY ? "" : nombreVisibleEmpresa(user?.company);

  const handleProfileChange = (updates) => saveToCloud({ profile: updates });

  // La TIENDA no se puede escribir desde el cliente (firestore.rules): va por una
  // function, que comprueba que el centro existe y es de esa empresa.
  const [cambiandoTienda, setCambiandoTienda] = useState(false);

  // `localPatch` existe porque el servidor hace MÁS que lo enviado: al salir de ANGED
  // vacía también rango y marca companyVerified. Pintar solo `updates` dejaría la
  // pantalla a medias (seguiría enseñando el desplegable de rango de una empresa que
  // ya no es la suya) hasta que llegara el snapshot.
  const handleStoreChange = async (updates, localPatch = updates) => {
    setCambiandoTienda(true);
    try {
      await cambiarMiTienda(updates);
      // El servidor ya lo ha guardado: píntalo sin esperar al onSnapshot. Sin esto,
      // el desplegable seguía en la empresa vieja hasta que llegara el snapshot —y
      // si la conexión estaba dormida, hasta reabrir la app.
      applyProfileLocally(localPatch);
      toast('Guardado.', 'success');
    } catch (error) {
      toast('No se pudo guardar el cambio: ' + (error?.message || error), 'error');
    }
    setCambiandoTienda(false);
  };

  // Cambiar de EMPRESA pasa por la misma function que la tienda, porque las dos cosas
  // van juntas: cada empresa tiene sus centros, así que la tienda se vacía y hay que
  // reelegirla. Y desde el 28-ago-2026 también cubre entrar y salir de ANGED.
  const handleCompanyChange = (newCompany) => {
    // Fuera de ANGED es todo lo que no tiene convenio conocido: "Otra empresa" y
    // también las cadenas que salen por su nombre (Mercadona, Lidl…). Todas reciben
    // el mismo trato — sin tienda, sin rango y con la cuenta activa.
    if (!isKnownCompany(newCompany)) {
      // Fuera de ANGED no hay convenio: el servidor vacía tienda y rango.
      handleStoreChange(
        { company: newCompany, store: "" },
        { company: newCompany, store: "", rank: "", companyVerified: false }
      );
      return;
    }
    // El rango se VACÍA, no se elige por él. Antes se ponía el PRIMERO del convenio
    // nuevo (Object.keys(...)[0]), que en Supercor, S. Romero y ECI es "Jefes": quien
    // cambiaba de empresa en Ajustes quedaba guardado como jefe sin enterarse, con los
    // objetivos de ese puesto (235 días trabajados frente a 258 del personal base).
    // Vacío obliga a elegir, igual que en el alta.
    handleStoreChange(
      { company: newCompany, rank: "", store: "" },
      { company: newCompany, rank: "", store: "", companyVerified: true }
    );
  };

  // La empresa se guarda al SALIR del campo, no en cada tecla. Mientras no se edita, el
  // borrador es null y se ve lo guardado.
  const [borrador, setBorrador] = useState(null);
  // Lo escrito se parece a una empresa con convenio: no se guarda nada hasta que
  // responda, porque salir de su empresa por una errata le vaciaría rango y tienda.
  const [duda, setDuda] = useState(null); // { empresa, escrito }

  const porAplicar = esOtraEmpresa && borrador === null ? reconocerEmpresa(user?.company) : null;

  const guardarEmpresa = (escrito) => {
    setDuda(null);
    setBorrador(null);
    const conocida = reconocerEmpresa(escrito);
    if (conocida) {
      if (esOtraEmpresa || conocida !== user?.company) handleCompanyChange(conocida);
      return;
    }
    const nombre = buscarEnLista(escrito, otrasEmpresas) ?? escrito;
    if (nombre === user?.company) return;
    // Entre dos empresas sin convenio solo cambia el nombre: no hace falta el servidor.
    if (esOtraEmpresa) handleProfileChange({ company: nombre, companyVerified: false });
    else handleCompanyChange(nombre);
  };

  const alSalir = () => {
    if (borrador === null) return;
    const escrito = limpiarNombreEmpresa(borrador);
    if (!escrito || escrito === guardada) { setBorrador(null); setDuda(null); return; }
    const empresa = sugerirEmpresa(escrito);
    if (empresa) { setDuda({ empresa, escrito }); return; }
    guardarEmpresa(escrito);
  };

  return (
    <>
      <div className="flex flex-col space-y-1">
        <label htmlFor="mi-empresa-nombre" className="text-[9px] text-white/60 uppercase font-black tracking-widest ml-1">Empresa</label>
        <input
          id="mi-empresa-nombre"
          type="text"
          value={borrador ?? guardada}
          maxLength={60}
          disabled={cambiandoTienda}
          placeholder="Escribe el nombre de tu empresa"
          onChange={(e) => { setBorrador(e.target.value); setDuda(null); }}
          onBlur={alSalir}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          className="w-full bg-white/10 border border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] p-2.5 rounded-xl text-xs outline-none text-white placeholder:text-white/40 font-medium"
        />
      </div>
      {duda && (
        <SugerenciaEmpresa
          oscuro
          empresa={duda.empresa}
          onSi={() => guardarEmpresa(nombreVisibleEmpresa(duda.empresa))}
          onNo={() => guardarEmpresa(duda.escrito)}
        />
      )}

      {/* Quien la escribió a mano antes de que la app las reconociera (hasta la 3.15). */}
      {porAplicar && (
        <button
          type="button"
          data-testid="aplicar-convenio"
          disabled={cambiandoTienda}
          onClick={() => handleCompanyChange(porAplicar)}
          className="w-full py-2.5 rounded-xl text-[11px] font-black uppercase bg-marca-600 text-white"
        >
          Aplicar mi convenio
        </button>
      )}

      {!esOtraEmpresa && (
        <>
          <div className="flex flex-col space-y-1 mt-1">
            <label htmlFor="mi-rango" className="text-[9px] text-white/60 uppercase font-black tracking-widest ml-1">Rango</label>
            <div className="relative">
              <select
                id="mi-rango"
                value={currentRank}
                onChange={(e) => handleProfileChange({ rank: e.target.value })}
                className="w-full bg-white/10 border border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] p-2.5 pr-8 rounded-xl text-xs outline-none text-white appearance-none font-medium"
              >
                {/* Solo mientras no haya rango guardado (recién cambiada la empresa). */}
                {!currentRank && <option value="" disabled className="text-slate-800">Selecciona tu rango...</option>}
                {Object.keys(COMPANY_RULES[currentCompany] || {}).map(r => <option key={r} value={r} className="text-slate-800">{r}</option>)}
              </select>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-white/30">
                <ChevronDown size={14} />
              </div>
            </div>
          </div>

        <div className="flex flex-col space-y-1 mt-1">
          <span className="text-[9px] text-white/60 uppercase font-black tracking-widest ml-1 flex items-center gap-1">
            <Store size={10} className="text-marca-500"/> Centro / Tienda
          </span>
          <div className="relative">
            <select
              value={currentStore}
              disabled={cambiandoTienda}
              onChange={(e) => handleStoreChange({ store: e.target.value })}
              className="w-full bg-white/10 border border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] p-2.5 pr-8 rounded-xl text-xs outline-none text-white appearance-none font-medium"
            >
              <option value="" disabled className="text-slate-800">Selecciona tu tienda...</option>
              {sortedStores.map(s => (
                <option key={s.name} value={s.name} className="text-slate-800">{formatStoreName(s.name)}</option>
              ))}
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-white/30">
              <ChevronDown size={14} />
            </div>
          </div>
        </div>

        <div className="flex flex-col space-y-1 mt-1">
          <span className="text-[9px] text-white/60 uppercase font-black tracking-widest ml-1 flex items-center gap-1">
            <Store size={10} className="text-marca-500"/> Sección
          </span>
          <div className="relative">
            <select
              value={user?.section || "Sin especificar"}
              onChange={(e) => handleProfileChange({ section: e.target.value })}
              className="w-full bg-white/10 border border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] p-2.5 pr-8 rounded-xl text-xs outline-none text-white appearance-none font-medium"
            >
              <option value="Sin especificar" className="text-slate-800">Sin especificar</option>
              <option value="Charcutería" className="text-slate-800">Charcutería</option>
              <option value="Carnicería" className="text-slate-800">Carnicería</option>
              <option value="Pescadería" className="text-slate-800">Pescadería</option>
              <option value="Panadería" className="text-slate-800">Panadería/Platos</option>
              <option value="Frutería" className="text-slate-800">Frutería</option>
              <option value="Sala" className="text-slate-800">Sala</option>
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-white/30">
              <ChevronDown size={14} />
            </div>
          </div>
        </div>

        </>
      )}
    </>
  );
}
