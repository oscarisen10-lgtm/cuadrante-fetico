import React, { useState } from 'react';
import { Settings, Building2, Trash2, AlertTriangle, Fingerprint, Store, ChevronDown, HelpCircle, Target, Share2, Link2, CalendarDays, Clock, ShieldCheck } from 'lucide-react';
import { COMPANY_RULES, hasKnownConvenio, CUSTOM_TARGET_FIELDS, OTHER_COMPANY, isKnownCompany, buscarEnLista, limpiarNombreEmpresa, isAdminUser, URL_PRIVACIDAD, URL_SOPORTE, URL_CONDICIONES, jornadaDiariaDe, JORNADA_DIARIA_MAXIMA } from '../constants/config';
import { useOtrasEmpresas } from '../hooks/useOtrasEmpresas';
import { storesForCompany, formatStoreName } from '../constants/stores';
import { deleteUserAccount, cambiarMiTienda } from '../services/firebaseService';
import { esCancelacion } from '../services/socialLogin';
import { toast } from '../services/toastBus';
import { setHapticsEnabled, isHapticsEnabled, hapticLight } from '../utils/haptics';
import { compartirPorWhatsApp, copiarEnlace } from '../services/compartir';
import { CuentaCard } from './CuentaCard';

export const SettingsView = React.memo(function SettingsView({ user, settings, saveToCloud, applyProfileLocally, onOpenGuide, onCuenta }) {
  // Sin cuenta (15-dic-2026): empresa, tienda y sección van con la cuenta, y
  // el bloqueo biométrico y el borrado de cuenta no tienen sentido sin cuenta.
  const esInvitado = !!user?.isGuest;
  const modoAdmin = settings?.adminMode !== false;
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [haptics, setHaptics] = useState(isHapticsEnabled());

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await deleteUserAccount();
      // Auth state will automatically redirect to login
    } catch (error) {
      // Cuenta de Apple y ha cerrado la ventana de Apple: no se ha borrado nada.
      toast(esCancelacion(error)
        ? 'No se ha borrado nada: hace falta confirmar con Apple para eliminar la cuenta.'
        : 'Error al eliminar la cuenta: ' + error.message, 'error');
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };
  // Empresa de fuera de ANGED: no conocemos su convenio, así que solo tiene el
  // nombre de su empresa (a mano) y los objetivos que se fije él.
  const esOtraEmpresa = !hasKnownConvenio(user);
  const currentCompany = user?.company || "Supercor";
  // Sin respaldo a "Personal de fresco": era MENTIRA sobre lo guardado. Un perfil sin
  // rango se pintaba como si tuviera ese, así que nadie sabía que le faltaba —y como
  // solo se guarda al tocar el desplegable, podía no llegar a guardarse nunca. Vacío
  // pinta "Selecciona tu rango...", que sí dice la verdad.
  const currentRank = user?.rank || "";
  const currentStore = user?.store || "";

  // Qué marca el desplegable de empresa. Quien está fuera de ANGED puede tener el
  // nombre de una empresa de la lista (Mercadona, o una que añadió el admin) o uno
  // escrito a mano ("Bar Paco"): en el segundo caso no hay opción que le corresponda,
  // así que se marca "Otra empresa" y el nombre real vive en el campo de al lado.
  // Lo escrito a mano lo ve el admin en su pantalla Empresas y puede añadirlo a la
  // lista (decisión de Óscar, 15-dic-2026). Sin cuenta no hay empresa: no se lee.
  const otrasEmpresas = useOtrasEmpresas(!esInvitado);
  const empresaDeLaLista = esOtraEmpresa ? buscarEnLista(user?.company, otrasEmpresas) : null;
  const valorEmpresa = esOtraEmpresa
    ? (empresaDeLaLista ?? OTHER_COMPANY)
    : currentCompany;

  // ¿Hay algo que enseñar junto a la empresa? El rango si es de ANGED, o el nombre
  // a mano si su empresa no está en la lista. Con Mercadona no hay ni una cosa ni
  // la otra y el desplegable ocupa el ancho entero.
  const segundaColumna = !esOtraEmpresa || !empresaDeLaLista;

  // Solo los campos que de verdad cambian: `user` lleva `uid` e `isAdminClaim`
  // (los añade useAuth al leer el snapshot), y si se hiciera spread del objeto
  // entero esos dos acabarían guardados dentro de profile en Firestore.
  const handleProfileChange = async (updates) => {
    saveToCloud({ profile: updates });
  };

  // La TIENDA no se puede escribir desde el cliente (firestore.rules): va por una
  // function. Esa function aún devuelve la cuenta a "pendiente" de delegado, pero la
  // app ya no lo mira desde que se quitaron los delegados (15-dic-2026).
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
      // Fuera de ANGED no hay convenio: el servidor vacía tienda y rango. La cuenta
      // se queda activa (ahí fuera no hay delegado que pudiera reactivarla).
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

  // Los campos de texto se guardan al SALIR del campo (onBlur), no en cada tecla:
  // cada guardado es una escritura en Firestore. Mientras no se estén editando, el
  // borrador es null y el input muestra lo guardado en el perfil; así el campo se
  // rellena solo cuando el perfil llega de la nube después de montar la pantalla.
  const [companyDraft, setCompanyDraft] = useState(null);
  const [targetsDraft, setTargetsDraft] = useState({});
  // Jornada diaria (solo sin cuenta): de ella sale su saldo de horas en el Resumen.
  // En horas y minutos, como la Agenda (una jornada de 4h20 tiene que poder ponerse).
  // Se guarda en horas con decimales, como las horas de cada día.
  const minutosJornada = Math.round(jornadaDiariaDe(user) * 60);
  const [jornadaDraft, setJornadaDraft] = useState(null); // { h, m } mientras se teclea
  const jornadaVista = jornadaDraft ?? { h: String(Math.floor(minutosJornada / 60)), m: String(minutosJornada % 60) };
  const cambiarJornada = (campo, valor) => setJornadaDraft({ ...jornadaVista, [campo]: valor.replace(/\D/g, '').slice(0, 2) });
  // Se guarda al salir del campo. Lo que no sea una jornada posible (0 h, más de 12 h,
  // 75 minutos) se descarta y vuelve a verse la de antes.
  const commitJornada = () => {
    if (jornadaDraft === null) return;
    const h = parseInt(jornadaDraft.h || '0', 10);
    const m = parseInt(jornadaDraft.m || '0', 10);
    setJornadaDraft(null);
    const total = h * 60 + m;
    if (m < 60 && total > 0 && total <= JORNADA_DIARIA_MAXIMA * 60 && total !== minutosJornada) {
      handleProfileChange({ jornadaDiaria: total / 60 });
    }
  };

  const savedTarget = (key) => (user?.customTargets?.[key] ? String(user.customTargets[key]) : "");
  const targetValue = (key) => targetsDraft[key] ?? savedTarget(key);

  const commitTargets = () => {
    const limpios = {};
    CUSTOM_TARGET_FIELDS.forEach(({ key, max }) => {
      const n = parseInt(targetValue(key), 10);
      if (Number.isFinite(n) && n > 0) limpios[key] = Math.min(n, max);
    });
    setTargetsDraft({});
    handleProfileChange({ customTargets: limpios });
  };

  const sortedStores = [...storesForCompany(currentCompany)].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="flex flex-col space-y-5 animate-in fade-in duration-300 pb-20">
      <CuentaCard user={user} onCuenta={onCuenta} />

      {/* Modo admin (solo la cuenta con la marca de admin): cambia las pestañas por
          Usuarios y Empresas. Apagado, el admin ve la app como cualquiera. Se quitó
          el 15-dic-2026 con delegados y noticias y Óscar lo pidió de vuelta ese mismo
          día, ya solo con usuarios y empresas. Por defecto encendido, como antes. */}
      {!esInvitado && isAdminUser(user) && (
        <div data-testid="interruptor-admin" className="rounded-[2rem] p-5 flex justify-between items-center gap-3" style={{ background: 'linear-gradient(180deg,#1e293b,#0f172a)', boxShadow: '0 16px 38px -14px rgba(0,0,0,0.5)', border: '1px solid rgba(99,102,241,0.35)' }}>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-indigo-300 uppercase leading-none flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-indigo-400" /> Modo admin
            </span>
            <span className="text-[10px] text-white/60 uppercase mt-1.5 font-medium tracking-tight">
              {modoAdmin ? 'Usuarios y empresas' : 'Viendo la app como usuario normal'}
            </span>
          </div>
          <button
            role="switch"
            aria-checked={modoAdmin}
            onClick={() => saveToCloud({ settings: { ...settings, adminMode: !modoAdmin } })}
            className={`w-12 h-6 shrink-0 rounded-full relative transition-colors ${modoAdmin ? 'bg-indigo-500' : 'bg-white/20'}`}
            aria-label={modoAdmin ? 'Cambiar a modo usuario' : 'Cambiar a modo admin'}
          >
            <div className={`absolute top-1 size-4 bg-white rounded-full transition-all ${modoAdmin ? 'left-7' : 'left-1'}`}></div>
          </button>
        </div>
      )}

      <div className="rounded-[2rem] p-6 flex flex-col" style={{ background: 'linear-gradient(180deg,#1e293b,#0f172a)', boxShadow: '0 16px 38px -14px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.06)' }}>
        <h3 className="text-xs font-black text-white/50 uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-white/5 pb-3"><Settings size={16}/> Preferencias</h3>
        <div className="space-y-6">
          {/* data-tour: puntos que ilumina el tutorial (ver constants/screenTips) */}
          {/* data-tour distinto según el usuario: el paso del tutorial que habla de
              puesto, tienda y sección no le vale a quien solo tiene empresa. Los
              pasos `optional` de screenTips se caen solos (ver TipBubble). */}
          <div data-tour={esInvitado ? "set-alta" : esOtraEmpresa ? "set-empresa" : "set-puesto"} className="flex flex-col gap-4 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-4 rounded-2xl border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.07)]">
             <div className="flex items-center gap-2 mb-1">
                <Building2 size={14} className="text-marca-500" />
                <span className="text-xs font-bold text-white uppercase leading-none">{esInvitado ? "Mi Contrato" : esOtraEmpresa ? "Mi Empresa" : "Mi Puesto"}</span>
             </div>

             {/* Fuera de ANGED no se enseñan rango, centro ni sección: no calculan nada
                 y pueden no venir a cuento (un camarero no tiene "sección de
                 charcutería"). Lo que sí se enseña siempre es la EMPRESA.

                 Empresa: SIEMPRE visible, también fuera de ANGED. Hasta el 28-ago-2026
                 quien se registraba en "Otra empresa" solo veía un campo de texto y se
                 quedaba encerrado ahí; el aviso le decía que hablara con su delegado,
                 pero no existía ninguna pantalla —ni de delegado ni de admin— capaz de
                 moverle. Ahora se entra y se sale por aquí, y la verificación del
                 delegado la sigue garantizando la function (ver cambiarMiTienda). */}
             {!esInvitado && (<>
             <div className={segundaColumna ? "grid grid-cols-2 gap-3" : ""}>
               <div className="flex flex-col space-y-1">
                  <span className="text-[9px] text-white/60 uppercase font-black tracking-widest ml-1">Empresa</span>
                  <select
                    value={valorEmpresa}
                    disabled={cambiandoTienda}
                    onChange={(e) => handleCompanyChange(e.target.value)}
                    className="w-full bg-white/10 border border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] p-2 rounded-xl text-xs outline-none text-white appearance-none"
                  >
                    {/* Agrupadas como en el registro: son 26 y el grupo explica por qué
                        unas piden centro y rango y otras no. */}
                    <optgroup label="Con convenio en la app">
                      {Object.keys(COMPANY_RULES).map(c => <option key={c} value={c} className="text-slate-800">{c}</option>)}
                    </optgroup>
                    <optgroup label="Otras empresas">
                      {otrasEmpresas.map(c => <option key={c} value={c} className="text-slate-800">{c}</option>)}
                      <option value={OTHER_COMPANY} className="text-slate-800">{OTHER_COMPANY}</option>
                    </optgroup>
                  </select>
               </div>
               {/* La segunda columna solo existe si tiene algo que decir: el rango
                   (ANGED) o el nombre a mano (empresa que no está en la lista). Quien
                   elige Mercadona no necesita ninguna de las dos, y una celda vacía a
                   media pantalla se lee como un campo que falta. */}
               {segundaColumna && (
                 <div className="flex flex-col space-y-1">
                    {esOtraEmpresa ? (
                      <>
                        <label htmlFor="mi-empresa-nombre" className="text-[9px] text-white/60 uppercase font-black tracking-widest ml-1">¿Cuál es tu empresa?</label>
                        <input
                          id="mi-empresa-nombre"
                          type="text"
                          value={companyDraft ?? (user?.company === OTHER_COMPANY ? "" : (user?.company || ""))}
                          maxLength={60}
                          placeholder="Escribe su nombre"
                          onChange={(e) => setCompanyDraft(e.target.value)}
                          onBlur={() => {
                            if (companyDraft === null) return;
                            setCompanyDraft(null);
                            // Si ya está en la lista ("mercadona" → "Mercadona"), se
                            // guarda con el nombre de la lista y el desplegable la marca.
                            const limpio = limpiarNombreEmpresa(companyDraft);
                            const nombre = buscarEnLista(limpio, otrasEmpresas) ?? (limpio || OTHER_COMPANY);
                            if (nombre !== user?.company) handleProfileChange({ company: nombre, companyVerified: false });
                          }}
                          className="w-full bg-white/10 border border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] p-2 rounded-xl text-xs outline-none text-white placeholder:text-white/25 font-medium"
                        />
                      </>
                    ) : (
                      <>
                        <span className="text-[9px] text-white/60 uppercase font-black tracking-widest ml-1">Rango</span>
                        <select
                          value={currentRank}
                          onChange={(e) => handleProfileChange({ rank: e.target.value })}
                          className="w-full bg-white/10 border border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] p-2 rounded-xl text-xs outline-none text-white appearance-none"
                        >
                          {/* Solo se ve mientras no haya rango guardado (recién cambiada
                              la empresa): sin ella, el desplegable enseñaría el primero
                              de la lista como si fuera el suyo. */}
                          {!currentRank && <option value="" disabled className="text-slate-800">Selecciona tu rango...</option>}
                          {Object.keys(COMPANY_RULES[currentCompany] || {}).map(r => <option key={r} value={r} className="text-slate-800">{r}</option>)}
                        </select>
                      </>
                    )}
                 </div>
               )}
             </div>

             {/* Empresa escrita a mano: el admin la ve en su pantalla Empresas y puede
                 añadirla a la lista para todos (decisión de Óscar, 15-dic-2026). */}
             {esOtraEmpresa && !empresaDeLaLista && (
               <p data-testid="aviso-empresa-nueva" className="text-[10px] text-white/55 leading-snug -mt-1 ml-1">
                 {user?.company && user.company !== OTHER_COMPANY
                   ? <>«{user.company}» aún no está en la lista. El administrador la revisará para añadirla.</>
                   : <>Escribe el nombre de tu empresa y el administrador la añadirá a la lista.</>}
               </p>
             )}

             {!esOtraEmpresa && (
               <>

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
             </>)}

             {/* Fecha de alta. Sale de aquí la parte proporcional de dos cosas:
                 las pagas extra (quien no lleva el periodo entero cobra solo lo
                 devengado) y los objetivos anuales del Resumen (quien entra el 6
                 de julio no tiene el tope de 22 domingos, sino 11 — ver
                 config.proporcionAnual). Sin el dato se asume año completo y paga
                 entera, que es lo de la mayoría, así que no rellenarlo no rompe nada.
                 Se enseña también a quien está fuera de ANGED: el registro ya le
                 pide la fecha, y sus objetivos a mano se prorratean igual, así que
                 tiene que poder corregirla. */}
             <div className="flex flex-col space-y-1 mt-1">
               <span className="text-[9px] text-white/60 uppercase font-black tracking-widest ml-1 flex items-center gap-1">
                 <CalendarDays size={10} className="text-marca-500"/> Antigüedad · fecha de alta
               </span>
               <input
                 type="date"
                 value={user?.fechaAlta || ''}
                 max={new Date().toISOString().slice(0, 10)}
                 onChange={(e) => handleProfileChange({ fechaAlta: e.target.value })}
                 className="w-full bg-white/10 border border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] p-2.5 rounded-xl text-xs outline-none text-white font-medium"
                 aria-label="Fecha de alta en la empresa"
               />
             </div>

             {esInvitado && (
               <div data-tour="set-jornada" className="flex flex-col space-y-1 mt-1">
                 <span className="text-[9px] text-white/60 uppercase font-black tracking-widest ml-1 flex items-center gap-1">
                   <Clock size={10} className="text-marca-500"/> Jornada diaria
                 </span>
                 <div className="flex items-center gap-2">
                   {[['h', 'Horas', 'h'], ['m', 'Minutos', 'min']].map(([campo, nombre, unidad]) => (
                     <label key={campo} className="flex-1 flex items-center gap-1.5 bg-white/10 border border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] rounded-xl pr-3">
                       <input
                         type="text"
                         inputMode="numeric"
                         value={jornadaVista[campo]}
                         onChange={(e) => cambiarJornada(campo, e.target.value)}
                         onBlur={commitJornada}
                         className="w-full min-w-0 bg-transparent p-2.5 text-xs outline-none text-white font-medium text-right"
                         aria-label={`${nombre} de tu jornada diaria`}
                       />
                       <span className="text-[10px] text-white/50 font-bold">{unidad}</span>
                     </label>
                   ))}
                 </div>
                 <span className="text-[10px] text-white/50 font-medium ml-1 leading-snug">Lo que trabajes de más o de menos cada día sale en el Resumen, en el saldo de horas.</span>
               </div>
             )}
          </div>

          {/* Objetivos a mano: solo para quien está fuera de ANGED. De su convenio no
              sabemos nada, así que los pone él. Lo que deje vacío sale como contador. */}
          {esOtraEmpresa && (
            <div data-tour="set-objetivos" className="flex flex-col gap-4 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-4 rounded-2xl border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.07)]">
              <div className="flex items-center gap-2">
                <Target size={14} className="text-marca-500" />
                <span className="text-xs font-bold text-white uppercase leading-none">Mis Objetivos</span>
              </div>
              <p className="text-[11px] text-white/60 font-medium leading-snug -mt-2">
                {esInvitado
                  ? 'Sin cuenta la app no sabe tu convenio. Escribe aquí tus objetivos anuales y el Resumen los usará. Lo que dejes vacío se muestra como contador, sin barra.'
                  : 'No conocemos el convenio de tu empresa. Escribe aquí tus objetivos anuales y el Resumen los usará. Lo que dejes vacío se muestra como contador, sin barra.'}
              </p>
              <div className="grid grid-cols-2 gap-3">
                {CUSTOM_TARGET_FIELDS.map(({ key, label, max }) => (
                  <div key={key} className="flex flex-col space-y-1">
                    <span className="text-[9px] text-white/60 uppercase font-black tracking-widest ml-1">{label}</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={max}
                      value={targetValue(key)}
                      placeholder="—"
                      onChange={(e) => setTargetsDraft(d => ({ ...d, [key]: e.target.value }))}
                      onBlur={commitTargets}
                      className="w-full bg-white/10 border border-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] p-2 rounded-xl text-xs outline-none text-white placeholder:text-white/25"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-between items-center bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-4 rounded-2xl border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.07)]">
            <div className="flex flex-col">
                <span className="text-xs font-bold text-white uppercase leading-none">Vibración</span>
                <span className="text-[10px] text-white/60 uppercase mt-1.5 font-medium tracking-tight">Vibración al pulsar botones</span>
            </div>
            <button onClick={() => {
                const v = !haptics;
                setHaptics(v);
                setHapticsEnabled(v);
                if (v) hapticLight();
            }} className={`w-12 h-6 rounded-full relative transition-colors ${haptics ? 'bg-marca-500' : 'bg-white/20'}`}>
               <div className={`absolute top-1 size-4 bg-white rounded-full transition-all ${haptics ? 'left-7' : 'left-1'}`}></div>
            </button>
          </div>

          {!esInvitado && (
          <div data-tour="set-biometrico" className="flex justify-between items-center bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-4 rounded-2xl border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.07)]">
            <div className="flex flex-col">
                <span className="text-xs font-bold text-white uppercase leading-none flex items-center gap-1.5"><Fingerprint size={14} className="text-marca-500"/> Bloqueo Biométrico</span>
                <span className="text-[10px] text-white/60 uppercase mt-1.5 font-medium tracking-tight">Exigir FaceID/Huella al abrir app</span>
            </div>
            <button onClick={() => {
                const newSettings = {...settings, useBiometric: !settings.useBiometric};
                saveToCloud({settings: newSettings});
            }} className={`w-12 h-6 rounded-full relative transition-colors ${settings?.useBiometric ? 'bg-marca-500' : 'bg-white/20'}`}>
               <div className={`absolute top-1 size-4 bg-white rounded-full transition-all ${settings?.useBiometric ? 'left-7' : 'left-1'}`}></div>
            </button>
          </div>
          )}

          {/* Los minutos de descanso se eligen ahora en Fichar (TrackerView). */}

          {/* Tutorial — vuelve a empezar desde la bienvenida. Siempre disponible,
              también para cuentas pendientes (Ajustes nunca está bloqueado). */}
          <button
            data-tour="set-tutorial"
            onClick={() => { hapticLight(); onOpenGuide?.(); }}
            className="w-full flex justify-between items-center bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-4 rounded-2xl border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.07)] active:scale-[0.98] transition-transform text-left"
          >
             <div className="flex flex-col">
                <span className="text-xs font-bold text-white uppercase leading-none flex items-center gap-1.5">
                  <HelpCircle size={14} className="text-marca-500"/> Tutorial
                </span>
                <span className="text-[10px] text-white/60 uppercase mt-1.5 font-medium tracking-tight">Verlo otra vez desde el principio</span>
             </div>
             <span className="bg-marca-600 text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase shadow-md shrink-0">Ver</span>
          </button>

          {/* Compartir — el único sitio fijo desde el que se recomienda la app. Se
              manda /descargar, no la ficha de una tienda: quien lo recibe puede
              tener Android o iPhone (ver services/compartir.js). */}
          <div className="flex flex-col gap-3 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-4 rounded-2xl border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.07)]">
             <div className="flex flex-col">
                <span className="text-xs font-bold text-white uppercase leading-none flex items-center gap-1.5">
                  <Share2 size={14} className="text-marca-500"/> Compartir con compañeros
                </span>
                <span className="text-[10px] text-white/60 uppercase mt-1.5 font-medium tracking-tight">Pásales la app para que se la descarguen</span>
             </div>
             <div className="flex gap-2">
                <button
                  onClick={() => { hapticLight(); compartirPorWhatsApp(); }}
                  className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-b from-marca-500 to-marca-700 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-[0_4px_10px_rgba(22,162,179,0.4)] active:scale-95 transition-transform"
                  aria-label="Compartir la app por WhatsApp"
                >
                  <Share2 size={13}/> WhatsApp
                </button>
                <button
                  onClick={async () => {
                    hapticLight();
                    if (await copiarEnlace()) toast('Enlace copiado. Ya puedes pegarlo donde quieras.', 'success');
                    else toast('Tu navegador no deja copiar. Comparte por WhatsApp.', 'warning');
                  }}
                  className="px-4 flex items-center justify-center gap-2 bg-white/10 text-white/70 rounded-xl text-[10px] font-black uppercase tracking-widest border border-white/10 active:scale-95 transition-transform"
                  aria-label="Copiar el enlace de descarga"
                >
                  <Link2 size={13}/> Copiar
                </button>
             </div>
          </div>

           {/* Zona peligrosa — Eliminar cuenta (Requisito Apple App Store) */}
           {!esInvitado && (
           <div className="flex justify-between items-center bg-rose-500/10 p-4 rounded-2xl border border-rose-500/20 mt-2">
              <div className="flex flex-col">
                 <span className="text-xs font-bold text-rose-400 uppercase leading-none">Eliminar Cuenta</span>
                 <span className="text-[10px] text-white/60 uppercase mt-1.5 font-medium tracking-tight">Borrar todos tus datos permanentemente</span>
              </div>
              <button onClick={() => setShowDeleteModal(true)} className="bg-rose-600 text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase active:scale-95 shadow-md flex items-center gap-1.5">
                 <Trash2 size={14}/> Eliminar
              </button>
           </div>
           )}
        </div>
      </div>

      {/* Versión y, debajo, privacidad y soporte con su mismo aspecto (texto, no botón).
          Apple (5.1.1) y Google Play exigen que la política se pueda abrir desde la app
          (auditoría 25-oct-2026, H-04). URL absoluta a propósito, ver URL_PRIVACIDAD en
          constants/config. El py-1 de los enlaces solo agranda la zona táctil. */}
      <div className="flex flex-col items-center gap-0.5 text-[9px] font-bold uppercase tracking-widest text-slate-500 text-center -mt-1">
        <p>Versión {__APP_VERSION__}</p>
        <p>
          <a href={URL_PRIVACIDAD} target="_blank" rel="noopener noreferrer" className="py-1">Política de privacidad</a>
          <span aria-hidden="true"> · </span>
          <a href={URL_CONDICIONES} target="_blank" rel="noopener noreferrer" className="py-1">Condiciones</a>
          <span aria-hidden="true"> · </span>
          <a href={URL_SOPORTE} target="_blank" rel="noopener noreferrer" className="py-1">Soporte</a>
        </p>
      </div>

      {/* Modal de confirmación de eliminación */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[110] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in">
          <div className="bg-white rounded-[2rem] p-6 shadow-2xl w-full max-w-xs text-center border border-rose-50 animate-in zoom-in-95">
            <div className="mb-4 text-rose-500 flex justify-center"><AlertTriangle size={40}/></div>
            <h3 className="text-base font-black text-slate-800 mb-2 uppercase italic leading-none tracking-tight">¿Eliminar tu cuenta?</h3>
            <p className="text-[10px] text-slate-500 mb-3 uppercase font-bold tracking-widest leading-relaxed">Esta acción es irreversible.<br/>Se borrarán todos tus datos,<br/>turnos y configuración.</p>
            <div className="flex gap-3">
              <button onClick={handleDeleteAccount} disabled={isDeleting} className={`flex-1 bg-rose-500 text-white py-3.5 rounded-xl font-black text-xs uppercase shadow-md active:scale-95 transition-all ${isDeleting ? 'opacity-70' : ''}`}>
                {isDeleting ? 'ELIMINANDO...' : 'SÍ, ELIMINAR'}
              </button>
              <button onClick={() => setShowDeleteModal(false)} className="flex-1 bg-slate-100 text-slate-600 py-3.5 rounded-xl font-black text-xs uppercase active:scale-95 transition-all hover:bg-slate-200">CANCELAR</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
