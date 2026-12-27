import { useState, useEffect, useMemo, useRef, Suspense, lazy, useCallback } from 'react';
import { HashRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { SplashScreen } from '@capacitor/splash-screen';
import { Network } from '@capacitor/network';
import { App as CapacitorApp } from '@capacitor/app';
import { NativeBiometric } from "@capgo/capacitor-native-biometric";
import { useAuth } from './hooks/useAuth';
import { useInvitado } from './hooks/useInvitado';
import { hayQueOfrecer } from './utils/suscripcion';
import { useTimer } from './hooks/useTimer';
import { useShifts } from './hooks/useShifts';
import { Clock, Calendar as CalendarIcon, PieChart, FileText, Settings, LogOut, WifiOff, Fingerprint, User, UploadCloud, Users, Building2 } from 'lucide-react';
import { isAdminUser } from './constants/config';
import { getFormattedDate } from './utils/dateUtils';
import { markFichado } from './services/firebaseService';
import { reconnectFirestore } from './firebase';
import { NavItem, LoadingLogo } from './components/UIComponents';
import { ToastContainer, ConfirmDialog } from './components/Toast';
import { DashboardView } from './components/DashboardView';
import { useScreenTips } from './hooks/useScreenTips';
import { toast } from './services/toastBus';
import { diasParaSubir } from './services/almacenLocal';

const TrackerView = lazy(() => import('./components/TrackerView').then(m => ({ default: m.TrackerView })));
const CalendarView = lazy(() => import('./components/CalendarView').then(m => ({ default: m.CalendarView })));
const LicenciasView = lazy(() => import('./components/LicenciasView').then(m => ({ default: m.LicenciasView })));
const SettingsView = lazy(() => import('./components/SettingsView').then(m => ({ default: m.SettingsView })));
// Entrar o crear cuenta ya no es la puerta de la app: se abre encima, desde Ajustes
// o desde la cabecera, solo para quien quiere tener cuenta.
const AuthView = lazy(() => import('./components/AuthView'));
const CompletarAlta = lazy(() => import('./components/CompletarAlta'));
const SuscripcionView = lazy(() => import('./components/SuscripcionView'));
// Modo admin: solo lo descarga quien tiene la marca de admin.
const AdminUsuariosView = lazy(() => import('./components/admin/AdminUsuariosView').then(m => ({ default: m.AdminUsuariosView })));
const AdminEmpresasView = lazy(() => import('./components/admin/AdminEmpresasView').then(m => ({ default: m.AdminEmpresasView })));
const AdminFichaUsuario = lazy(() => import('./components/admin/AdminFichaUsuario').then(m => ({ default: m.AdminFichaUsuario })));
// El bocadillo del tutorial solo sale la primera vez que se abre cada pantalla:
// cargarlo aparte deja el arranque de siempre intacto para quien ya lo ha visto.
const TipBubble = lazy(() => import('./components/TipBubble').then(m => ({ default: m.TipBubble })));

/**
 * NavigationBar — Bottom tab bar with React Router integration.
 * Each tab navigates to a route, and the browser back button works correctly.
 *
 * Las mismas cinco pestañas para todo el mundo, con cuenta o sin ella. Las de
 * delegado (Noticias, Censo) y las de admin (Gestión, Estadísticas) se quitaron el
 * 15-dic-2026 (decisión de Óscar) y sus pantallas se borraron del repo (siguen en el
 * historial git). La Nómina también salió de la barra, pero su código sigue aquí. El
 * servidor conserva lo suyo porque las versiones antiguas instaladas lo siguen usando.
 *
 * El modo admin volvió ese mismo día, con otras pestañas: Usuarios y Empresas en
 * lugar de Fichar, Agenda y Permisos. Se enciende y apaga en Ajustes.
 */
const TABS = [
  { path: '/dashboard', icon: <PieChart />, label: 'Resumen' },
  { path: '/track', icon: <Clock />, label: 'Fichar' },
  { path: '/calendar', icon: <CalendarIcon />, label: 'Agenda' },
  { path: '/licencias', icon: <FileText />,  label: 'Permisos' },
  { path: '/settings',  icon: <Settings />,  label: 'Ajustes' },
];

const TABS_ADMIN = [
  { path: '/dashboard', icon: <PieChart />, label: 'Resumen' },
  { path: '/admin/usuarios', icon: <Users />, label: 'Usuarios' },
  { path: '/admin/empresas', icon: <Building2 />, label: 'Empresas' },
  { path: '/settings',  icon: <Settings />,  label: 'Ajustes' },
];

function NavigationBar({ modoAdmin }) {
  const navigate = useNavigate();
  const location = useLocation();
  // La ficha de un usuario cuelga de la pestaña Usuarios.
  const currentPath = location.pathname.startsWith('/admin/usuario/') ? '/admin/usuarios' : location.pathname;
  const tabs = modoAdmin ? TABS_ADMIN : TABS;

  return (
    <nav
      className="flex justify-around items-center px-3 shrink-0"
      /* La barra se come el safe area inferior (indicador de inicio del iPhone): crece
         esa altura de más y la reserva como padding, así el blanco llega al borde de la
         pantalla y los iconos siguen centrados en sus 5rem, por encima del indicador. */
      style={{ height: 'calc(5rem + env(safe-area-inset-bottom))', paddingBottom: 'env(safe-area-inset-bottom)', background: 'linear-gradient(180deg, rgba(255,255,255,0.98), rgba(247,250,250,0.96))', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', boxShadow: '0 -1px 0 rgba(255,255,255,0.9) inset, 0 -8px 22px rgba(10,40,46,0.07)' }}
      role="tablist"
      aria-label="Navegación principal"
    >
      {tabs.map(tab => (
        <NavItem 
          key={tab.path}
          icon={tab.icon} 
          label={tab.label} 
          isActive={currentPath === tab.path} 
          onClick={() => navigate(tab.path)} 
        />
      ))}
    </nav>
  );
}

/**
 * AppContent — Main app shell with routing. Igual con cuenta que sin ella: lo
 * único que cambia es de dónde salen los datos (`datos` es useAuth o useInvitado,
 * que devuelven la misma forma).
 */
function AppContent({ user, datos, authHook, invitado }) {
  const esInvitado = !!user.isGuest;
  // La marca de admin la da el servidor (custom claim); el interruptor de Ajustes
  // solo elige qué pestañas ver. Las reglas y las functions comprueban la marca igual.
  const esAdmin = !esInvitado && isAdminUser(user);
  const {
    saveToCloud, applyProfileLocally,
    settings, shifts, activeShift, workTimeAccumulated, isBreakActive, breakStartTime
  } = datos;
  const { logoutUser, altaPendiente } = authHook;

  const modoAdmin = esAdmin && settings?.adminMode !== false;
  const { showBreakFinishedMsg, setShowBreakFinishedMsg, stopAlarm } = useTimer(activeShift, isBreakActive, workTimeAccumulated, breakStartTime, settings);
  const { shiftsMap } = useShifts(shifts);

  const [showConfirmLogout, setShowConfirmLogout] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  // Pantalla de cuenta abierta encima de la app: null, 'entrar' o 'registro'.
  const [pantallaCuenta, setPantallaCuenta] = useState(null);
  const [verPlanes, setVerPlanes] = useState(false);
  // Al entrar en la cuenta se cierra sola: ya no hay nada que hacer en ella. También
  // si ha entrado con Google/Apple por primera vez: lo siguiente es CompletarAlta.
  useEffect(() => { if (!esInvitado || altaPendiente) setPantallaCuenta(null); }, [esInvitado, altaPendiente]);

  // ── Tutorial ──
  // Cada pantalla explica lo suyo la primera vez que se abre; el botón de Ajustes
  // lo devuelve al principio para verlo las veces que haga falta.
  const { tip, dismiss: dismissTip, restart: restartTips } = useScreenTips();

  useEffect(() => {
    const checkNetwork = async () => {
      const status = await Network.getStatus();
      setIsOffline(!status.connected);
    };
    checkNetwork();

    const listener = Network.addListener('networkStatusChange', status => {
      setIsOffline(!status.connected);
    });
    
    return () => { listener.then(l => l?.remove?.()).catch(() => {}); };
  }, []);

  // ── Lo apuntado sin cuenta → a la cuenta ──
  // Al entrar (o al crear la cuenta) en un móvil donde ya se usaba la app sin
  // cuenta, se ofrece subir esos días. Solo los que la nube NO tiene: un día que ya
  // está en la cuenta manda sobre la copia del móvil, que podría ser más vieja. Se
  // espera a la primera tanda de turnos de la nube (shiftsLoaded) para saberlo.
  const [pasando, setPasando] = useState(false);
  const diasSinCuenta = useMemo(
    () => (esInvitado || !authHook.shiftsLoaded ? [] : diasParaSubir(invitado.datos, shifts, user.uid)),
    [esInvitado, authHook.shiftsLoaded, invitado.datos, user.uid, shifts]
  );

  const pasarALaCuenta = useCallback(async () => {
    setPasando(true);
    try {
      const n = diasSinCuenta.length;
      await saveToCloud({ shifts: [...shifts, ...diasSinCuenta] });
      await invitado.vaciar();
      toast(n === 1 ? 'Listo: 1 día pasado a tu cuenta.' : `Listo: ${n} días pasados a tu cuenta.`, 'success');
    } catch {
      // saveToCloud ya ha avisado del error; los datos siguen en el móvil.
    }
    setPasando(false);
  }, [diasSinCuenta, shifts, saveToCloud, invitado]);

  // ── Planes (27-dic-2026) ──
  // Se enseñan solos UNA vez por cuenta, cuando no hay otra pregunta en pantalla. La
  // espera deja ver la app antes y da tiempo a que llegue la marca de admin.
  const ofrecerPlanes = !esInvitado && !altaPendiente && authHook.shiftsLoaded && diasSinCuenta.length === 0
    && hayQueOfrecer({ interesVisto: user.interesVisto, esAdmin });
  useEffect(() => {
    if (!ofrecerPlanes) return undefined;
    const t = setTimeout(() => setVerPlanes(true), 2000);
    return () => clearTimeout(t);
  }, [ofrecerPlanes]);

  const toggleDescanso = useCallback(() => {
    const isNowActive = !isBreakActive;
    const newWorkTime = isNowActive ? workTimeAccumulated + Math.floor((Date.now() - activeShift.startTime) / 1000) : workTimeAccumulated;
    const newBreakStart = isNowActive ? Date.now() : null;
    const newActiveShift = isNowActive ? activeShift : { startTime: Date.now() };
    
    if (!isNowActive) {
      setShowBreakFinishedMsg(false);
      stopAlarm(); 
    }

    saveToCloud({ workTimeAccumulated: newWorkTime, breakStartTime: newBreakStart, isBreakActive: isNowActive, activeShift: newActiveShift });
  }, [isBreakActive, workTimeAccumulated, activeShift, saveToCloud, setShowBreakFinishedMsg, stopAlarm]);

  const iniciarTurno = useCallback(() => {
    saveToCloud({ activeShift: { startTime: Date.now() } });
    // Analítica (admin): marca que este usuario usa "Fichar" (mejor esfuerzo).
    if (user.uid) markFichado(user.uid);
  }, [saveToCloud, user.uid]);

  const cerrarTurno = useCallback((esHA, totalElapsedSeconds) => {
    const hoyStr = getFormattedDate(new Date());
    const filtered = shifts.filter(s => s.date !== hoyStr);
    const newShifts = [...filtered, { id: Date.now(), date: hoyStr, type: 'work', hours: totalElapsedSeconds / 3600, isHA: esHA }];
    
    setShowBreakFinishedMsg(false);
    stopAlarm(); 

    saveToCloud({ shifts: newShifts, activeShift: null, workTimeAccumulated: 0, isBreakActive: false, breakStartTime: null });
  }, [shifts, saveToCloud, setShowBreakFinishedMsg, stopAlarm]);

  const handleLogout = useCallback(async () => {
    await logoutUser();
    setShowConfirmLogout(false);
  }, [logoutUser]);

  const abrirCuenta = useCallback((modo) => (modo === 'planes' ? setVerPlanes(true) : setPantallaCuenta(modo)), []);

  return (
    /* Armazón de la app. En móvil la columna ocupa el 100% y el degradado de detrás no
       se llega a ver nunca; a partir de 640px (tablets, y el móvil en horizontal) la
       columna se ensancha por tramos en vez de quedarse clavada en el ancho de un
       teléfono, y lo que asoma a los lados es el mismo verde del arranque, no un gris
       vacío. No se estira sin límite a propósito: la tipografía de la app es de 8-10px
       y a lo ancho de un iPad de 13" las tarjetas quedarían desparramadas. */
    <div className="h-full flex justify-center font-sans overflow-hidden text-slate-800 relative" style={{ background: 'radial-gradient(circle at 50% 35%, #ecf9f8, #cdeff0 60%, #a3e2e2)' }}>
      <div className="w-full max-w-md sm:max-w-2xl lg:max-w-3xl bg-white h-full flex flex-col relative overflow-hidden sm:shadow-[0_0_60px_rgba(10,82,93,0.22)]">
        
        <header className="text-white pb-3 px-4 rounded-b-[1.5rem] shrink-0 z-10 relative overflow-hidden" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.6rem)', background: 'linear-gradient(160deg, #7fd3bd 0%, #16a2b3 55%, #0e7f8f 100%)', boxShadow: '0 8px 22px rgba(14,127,143,0.35), inset 0 2px 2px rgba(255,255,255,0.3)' }} role="banner">
          <div className="pointer-events-none absolute -top-10 -right-4 w-40 h-40 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.18), transparent 70%)' }} />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2" style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.16), transparent)' }} />
          <div className="relative z-10 flex justify-between items-center px-1">
            <h1 className="font-black text-lg italic leading-tight" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.18)' }}>
              {esInvitado ? 'Mi Cuadrante' : `Hola, ${user.fullName?.split(' ')[0] || ''}`}
            </h1>
            {esInvitado ? (
              <button onClick={() => setPantallaCuenta('entrar')} className="btn3d px-3 py-2 rounded-xl flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest" style={{ background: 'rgba(255,255,255,0.16)', boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.4), inset 0 -2px 4px rgba(0,0,0,0.15)' }} aria-label="Entrar en tu cuenta"><User size={14} /> Entrar</button>
            ) : (
              <button onClick={() => setShowConfirmLogout(true)} className="btn3d p-2.5 rounded-xl" style={{ background: 'rgba(255,255,255,0.16)', boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.4), inset 0 -2px 4px rgba(0,0,0,0.15)' }} aria-label="Cerrar sesión"><LogOut size={16} /></button>
            )}
          </div>

          {/* Sin cuenta no hace falta red para nada: el aviso solo tiene sentido
              cuando hay una nube con la que sincronizar. */}
          {isOffline && !esInvitado && (
            <div className="relative z-10 mt-2 bg-orange-500/90 backdrop-blur text-white text-[10px] font-bold py-1.5 px-3 rounded-full flex items-center justify-center gap-2 animate-in slide-in-from-top-2" role="alert">
              <WifiOff size={12} aria-hidden="true" />
              <span>Estás sin conexión. Usando datos guardados.</span>
            </div>
          )}
        </header>

        <main className="flex-1 p-4 overflow-y-auto scrollbar-hide flex flex-col min-h-0 relative z-0" role="main">
          {/* Sin key={location.pathname}: antes forzaba desmontar/re-montar Suspense+Routes
              en CADA navegación (reseteaba el boundary y volvía a mostrar "Cargando..."
              de chunks ya en caché). React Router ya intercambia solo la ruta activa, y
              cada vista trae su propia animación de entrada. */}
          <div className="flex-1 flex flex-col min-h-0">
          <Suspense fallback={<div className="flex-1 flex items-center justify-center"><LoadingLogo label="Cargando..." /></div>}>
            <Routes>
              <Route path="/dashboard" element={
                <DashboardView user={user} shifts={shifts} shiftsMap={shiftsMap} />
              } />
              <Route path="/track" element={
                <TrackerView
                  activeShift={activeShift} isBreakActive={isBreakActive} workTimeAccumulated={workTimeAccumulated} breakStartTime={breakStartTime}
                  showBreakFinishedMsg={showBreakFinishedMsg} settings={settings} saveToCloud={saveToCloud}
                  cerrarTurno={cerrarTurno} toggleDescanso={toggleDescanso} iniciarTurno={iniciarTurno}
                />
              } />
              <Route path="/calendar" element={
                <CalendarView shifts={shifts} shiftsMap={shiftsMap} saveToCloud={saveToCloud} user={user} />
              } />
              <Route path="/licencias" element={
                <LicenciasView user={user} />
              } />
              <Route path="/settings" element={
                <SettingsView user={user} settings={settings} saveToCloud={saveToCloud} applyProfileLocally={applyProfileLocally} onOpenGuide={restartTips} onCuenta={abrirCuenta} />
              } />
              {esAdmin && <>
                <Route path="/admin/usuarios" element={<AdminUsuariosView />} />
                <Route path="/admin/empresas" element={<AdminEmpresasView />} />
                <Route path="/admin/usuario/:uid" element={<AdminFichaUsuario />} />
              </>}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
          </div>
        </main>

        <NavigationBar modoAdmin={modoAdmin} />

        {showConfirmLogout && (
          <div className="fixed inset-0 z-[110] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in" role="dialog" aria-modal="true" aria-label="Confirmar cierre de sesión">
            <div className="rounded-[2rem] p-6 w-full max-w-xs text-center animate-in zoom-in-95" style={{ background: 'linear-gradient(180deg,#ffffff,#f4f5f7)', boxShadow: '0 24px 60px rgba(0,0,0,0.4), inset 0 1.5px 1px rgba(255,255,255,0.9)', border: '1px solid rgba(0,0,0,0.05)' }}>
              <div className="mx-auto mb-4 grid place-items-center w-16 h-16 rounded-full text-white" aria-hidden="true" style={{ background: 'linear-gradient(180deg,#fb7185,#e11d48)', boxShadow: '0 8px 18px rgba(225,29,72,0.45), inset 0 2px 2px rgba(255,255,255,0.5)' }}><LogOut size={30}/></div>
              <h3 className="text-base font-black text-slate-800 mb-2 uppercase italic leading-none tracking-tight">¿Cerrar sesión?</h3>
              <p className="text-[11px] text-slate-500 mb-6 uppercase font-bold tracking-widest leading-relaxed">Tus registros están<br/>seguros en la nube.</p>
              <div className="flex gap-3">
                <button onClick={handleLogout} className="btn3d flex-1 text-white py-3.5 rounded-2xl font-black text-xs uppercase" style={{ background: 'linear-gradient(180deg,#fb7185,#e11d48)', boxShadow: '0 6px 14px rgba(225,29,72,0.4), inset 0 1.5px 1px rgba(255,255,255,0.4)' }}>SALIR</button>
                <button onClick={() => setShowConfirmLogout(false)} className="btn3d flex-1 text-slate-600 py-3.5 rounded-2xl font-black text-xs uppercase" style={{ background: 'linear-gradient(180deg,#f1f3f5,#e2e5e9)', boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.9), 0 2px 4px rgba(0,0,0,0.08)' }}>CANCELAR</button>
              </div>
            </div>
          </div>
        )}

        {diasSinCuenta.length > 0 && (
          <div className="fixed inset-0 z-[110] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in" role="dialog" aria-modal="true" aria-label="Pasar los días de este móvil a tu cuenta">
            <div className="rounded-[2rem] p-6 w-full max-w-xs text-center animate-in zoom-in-95" style={{ background: 'linear-gradient(180deg,#ffffff,#f4f5f7)', boxShadow: '0 24px 60px rgba(0,0,0,0.4), inset 0 1.5px 1px rgba(255,255,255,0.9)', border: '1px solid rgba(0,0,0,0.05)' }}>
              <div className="mx-auto mb-4 grid place-items-center w-16 h-16 rounded-full text-white" aria-hidden="true" style={{ background: 'linear-gradient(180deg,#3ec0c4,#16a2b3)', boxShadow: '0 8px 18px rgba(22,162,179,0.45), inset 0 2px 2px rgba(255,255,255,0.5)' }}><UploadCloud size={30}/></div>
              <h3 className="text-base font-black text-slate-800 mb-2 uppercase italic leading-tight tracking-tight">
                {diasSinCuenta.length === 1 ? 'Tienes 1 día apuntado en este móvil' : `Tienes ${diasSinCuenta.length} días apuntados en este móvil`}
              </h3>
              <p className="text-[12px] text-slate-500 mb-6 font-medium leading-snug">¿Los pasamos a tu cuenta? Los días que ya tengas en la nube no se tocan.</p>
              <div className="flex flex-col gap-2.5">
                <button onClick={pasarALaCuenta} disabled={pasando} className={`btn3d w-full text-white py-3.5 rounded-2xl font-black text-xs uppercase ${pasando ? 'opacity-70' : ''}`} style={{ background: 'linear-gradient(180deg,#3ec0c4,#16a2b3)', boxShadow: '0 6px 14px rgba(22,162,179,0.4), inset 0 1.5px 1px rgba(255,255,255,0.4)' }}>{pasando ? 'Pasando…' : 'Pasar a mi cuenta'}</button>
                <button onClick={() => invitado.noPreguntarMasA(user.uid)} disabled={pasando} className="btn3d w-full text-slate-600 py-3.5 rounded-2xl font-black text-xs uppercase" style={{ background: 'linear-gradient(180deg,#f1f3f5,#e2e5e9)', boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.9), 0 2px 4px rgba(0,0,0,0.08)' }}>Ahora no</button>
              </div>
            </div>
          </div>
        )}
      </div>
      {pantallaCuenta && (
        <Suspense fallback={null}>
          <AuthView registroInicial={pantallaCuenta === 'registro'} onClose={() => setPantallaCuenta(null)} />
        </Suspense>
      )}
      {/* Primera vez con Google o Apple: falta su empresa. `key` = una pantalla
          nueva por cuenta (si sale y entra con otra, no hereda lo escrito). */}
      {altaPendiente && (
        <Suspense fallback={null}>
          <CompletarAlta key={altaPendiente.uid} pendiente={altaPendiente} onSalir={() => logoutUser()} />
        </Suspense>
      )}
      {verPlanes && !esInvitado && (
        <Suspense fallback={null}>
          <SuscripcionView uid={user.uid} respuesta={user.interesPlan} soloVer={esAdmin} onClose={() => setVerPlanes(false)} />
        </Suspense>
      )}
      {/* fallback={null}: el bocadillo aparece cuando esté listo, sin un "Cargando…"
          a pantalla completa por delante de la app recién pintada. */}
      {tip && !pantallaCuenta && !altaPendiente && !verPlanes && (
        <Suspense fallback={null}>
          {/* key: al cambiar de aviso se monta uno nuevo, así el recorrido por
              partes (Agenda) siempre empieza por su primer paso. */}
          <TipBubble key={tip.id} tip={tip} onDismiss={dismissTip} />
        </Suspense>
      )}
      <ToastContainer />
      <ConfirmDialog />
    </div>
  );
}

/**
 * App — Root component with auth flow, biometric lock, and router.
 */
export default function App() {
  const authHook = useAuth();
  const invitado = useInvitado();
  // logoutUser lo usa el botón de escape de la pantalla de bloqueo biométrico
  // ("Acceder con correo y contraseña"). Estaba disponible en AppContent pero NO
  // aquí, así que pulsarlo lanzaba un ReferenceError justo cuando más falta hace.
  const { user: cuenta, logoutUser } = authHook;
  // Sin cuenta la app se usa igual (15-dic-2026): los datos salen del móvil. Con
  // cuenta, salen siempre de la nube.
  const loading = authHook.loading || invitado.loading;
  const datos = cuenta ? authHook : invitado;
  const user = cuenta || invitado.user;
  // El bloqueo biométrico es de la CUENTA (su ajuste vive en la nube). Mirar solo
  // authHook.settings no basta: useAuth no lo limpia al cerrar sesión, y quien
  // saliera con el bloqueo puesto se encontraría la app sin cuenta bloqueada.
  const usaBiometria = !!cuenta && authHook.settings?.useBiometric === true;

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [biometricError, setBiometricError] = useState(false);

  // Guarda de reentrada: mientras haya una verificación EN CURSO, no se lanza otra.
  // El efecto de abajo puede re-dispararse (cambia `settings.useBiometric`, llega el
  // perfil de la nube, vuelve la app del segundo plano) mientras el diálogo del
  // sistema sigue abierto, y pedir una segunda verificación encima de la primera es
  // justo lo que producía el parpadeo del bucle que arregló el hotfix 3.8.1. Va en
  // un ref, no en estado: cambiarlo no debe provocar un render.
  const verificandoRef = useRef(false);

  const verifyBiometric = useCallback(async () => {
    if (verificandoRef.current) return;
    verificandoRef.current = true;
    try {
      const result = await NativeBiometric.isAvailable();
      if (result.isAvailable) {
        await NativeBiometric.verifyIdentity({
          reason: "Desbloquea Mi Cuadrante",
          title: "Inicio de Sesión Biométrico",
        });
        setIsUnlocked(true);
        setBiometricError(false);
      } else {
        setIsUnlocked(true);
      }
    } catch (e) {
      console.error(e);
      setBiometricError(true);
    } finally {
      // En `finally`: si se libera solo en el camino feliz, un fallo de verificación
      // dejaría el cerrojo puesto para siempre y el botón "Desbloquear" no volvería
      // a funcionar en toda la sesión.
      verificandoRef.current = false;
    }
  }, []);

  // Retirada del splash nativo. Depende SOLO de que la sesión esté resuelta, y
  // va en su propio efecto para que los cambios de biometría no lo re-disparen.
  //
  // Doble requestAnimationFrame: `useEffect` corre tras el commit de React, pero
  // el navegador puede no haber PINTADO todavía. Si se ocultara ahí, el splash
  // se retiraría un instante antes de que haya contenido en pantalla y se vería
  // un fogonazo vacío — justo lo que hace que el arranque parezca "varias
  // pantallas". Con dos frames encadenados, cuando el logo desaparece la app ya
  // está dibujada debajo.
  useEffect(() => {
    if (loading) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => {
        SplashScreen.hide().catch(() => {});
      });
    });
    return () => {
      cancelAnimationFrame(outer);
      if (inner) cancelAnimationFrame(inner);
    };
  }, [loading]);

  // ¿Está la app delante del usuario ahora mismo? Empieza en `true` (se arranca en
  // primer plano). Solo lo toca el listener de appStateChange, más abajo.
  //
  // Es ESTADO, no un ref, a propósito: tiene que poder disparar el efecto de abajo
  // cuando la app vuelve a primer plano (un ref cambiado no re-ejecuta ningún
  // efecto por sí solo, así que con un ref el diálogo de Face ID no volvería a
  // saltar nunca solo al reabrir la app).
  //
  // Y existe para que ese auto-disparo NUNCA se intente en segundo plano:
  // `appStateChange` con isActive:false se dispara cuando la app YA ha entrado en
  // background (en iOS es literalmente el evento didEnterBackgroundNotification,
  // según la documentación del plugin), y pedirle a LocalAuthentication que
  // muestre Face ID en ese momento falla — el sistema no deja abrir UI de una app
  // que no está en primer plano. Sin esta guarda, poner isUnlocked=false al ir a
  // segundo plano dispararía el efecto de abajo DE INMEDIATO (mientras la app aún
  // no es visible), la verificación fallaría en silencio, y al volver el usuario
  // vería "Error al verificar identidad" en vez del diálogo saltando limpio.
  const [isForeground, setIsForeground] = useState(true);

  // Depende de uid (estable), NO del objeto `user` entero: `user` cambia de
  // referencia con CADA actualización de perfil (incluida la del custom claim
  // de admin, que llega un instante después del login — ver useAuth.js). Si el
  // efecto dependiera de `user`, cualquiera de esos cambios lo re-disparaba a
  // mitad de una verificación biométrica ya en curso, reabriendo el diálogo del
  // sistema en bucle (parpadeo, "cancelar" sin efecto). Con uid, el efecto solo
  // se rearma cuando cambia DE SESIÓN (login/logout), que es lo que de verdad
  // le interesa: "hay alguien nuevo, comprueba su huella una vez".
  const uid = cuenta?.uid;
  useEffect(() => {
    if (!loading && isForeground) {
      if (uid && usaBiometria && !isUnlocked) {
        verifyBiometric();
      } else if (uid && !usaBiometria) {
        setIsUnlocked(true);
      }
    }
  }, [loading, uid, usaBiometria, isUnlocked, isForeground, verifyBiometric]);

  // Re-arma el bloqueo biométrico (auditoría 22-ago-2026, F-01). `isUnlocked` es
  // estado de React de ESTE componente, que nunca se desmonta entre sesiones (la
  // SPA no recarga al hacer logout): sin este efecto, cerrar sesión y volver a
  // entrar —con la misma cuenta o con otra, en el mismo proceso— heredaba el
  // isUnlocked=true de la sesión anterior y se saltaba la pantalla de huella/FaceID.
  useEffect(() => {
    if (!uid) setIsUnlocked(false);
  }, [uid]);

  // Re-arma el bloqueo al volver de segundo plano (mismo hallazgo). Un WebView de
  // Capacitor normalmente NO se destruye al pasar la app a segundo plano —sigue
  // vivo en memoria—, así que sin este listener "Bloqueo Biométrico" solo pedía
  // huella/FaceID la PRIMERA vez que se abría la app en todo el proceso, nunca al
  // reabrirla después de minimizarla.
  //
  // Al pasar a segundo plano, `isUnlocked` e `isForeground` bajan a false EN EL
  // MISMO evento: React agrupa las dos actualizaciones y el efecto de arriba, al
  // reaccionar al cambio, ve ya los dos valores finales — así nunca llega a
  // intentar verifyBiometric con la app invisible. Al volver a primer plano solo
  // cambia isForeground; isUnlocked sigue en false (se puso al ir a background),
  // así que el efecto de arriba se re-dispara SOLO, con la app ya visible, y ahí
  // sí abre el diálogo de Face ID/huella.
  useEffect(() => {
    if (!usaBiometria) return;
    const listenerPromise = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) setIsUnlocked(false);
      setIsForeground(isActive);
    });
    return () => { listenerPromise.then((l) => l.remove()).catch(() => {}); };
  }, [usaBiometria]);

  // Reconecta Firestore al volver de segundo plano. Este listener va SIEMPRE, a
  // diferencia del de arriba (que solo existe con el bloqueo biométrico activado).
  // Con la conexión dormida los onSnapshot dejan de traer nada y la app enseña
  // datos viejos —lo que se notaba al cambiar de empresa en Ajustes y tener que
  // cerrarla y reabrirla—. Solo se hace tras un rato fuera: alternar de app un
  // segundo no necesita tirar la conexión y volverla a montar.
  useEffect(() => {
    const MIN_BACKGROUND_MS = 30000;
    let salioAlFondo = 0;
    const listenerPromise = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        salioAlFondo = Date.now();
        return;
      }
      if (salioAlFondo && Date.now() - salioAlFondo > MIN_BACKGROUND_MS) {
        reconnectFirestore();
      }
      salioAlFondo = 0;
    });
    return () => { listenerPromise.then((l) => l.remove()).catch(() => {}); };
  }, []);

  if (loading) return (
    <div className="h-screen flex flex-col items-center justify-center" style={{ background: 'radial-gradient(circle at 50% 35%, #ecf9f8, #cdeff0 60%, #a3e2e2)' }} role="status" aria-label="Cargando aplicación">
      <LoadingLogo size={84} label="Sincronizando…" />
    </div>
  );

  if (usaBiometria && !isUnlocked) {
    return (
      <div className="h-[100dvh] flex flex-col items-center justify-center p-6 text-white text-center relative overflow-hidden" style={{ background: 'radial-gradient(120% 90% at 50% -10%, #1fafbb 0%, #0e7f8f 50%, #0a525d 100%)' }} role="dialog" aria-label="Pantalla de bloqueo biométrico">
        <div className="pointer-events-none absolute -top-20 -left-16 w-72 h-72 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.14), transparent 70%)' }} />
        <div className="pointer-events-none absolute bottom-0 -right-16 w-80 h-80 rounded-full" style={{ background: 'radial-gradient(circle, rgba(31,175,187,0.4), transparent 70%)' }} />
        <div className="relative w-28 h-28 mb-7 grid place-items-center rounded-full breathe" aria-hidden="true" style={{ background: 'rgba(255,255,255,0.16)', boxShadow: '0 0 40px rgba(255,255,255,0.25), inset 0 2px 4px rgba(255,255,255,0.4), inset 0 -6px 12px rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.3)' }}>
           <Fingerprint size={52} className="text-white"/>
        </div>
        <h1 className="relative text-2xl font-black italic mb-2" style={{ textShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>Aplicación Bloqueada</h1>
        <p className="relative text-sm font-medium text-marca-50/90 mb-8 max-w-xs">Usa tu huella dactilar o FaceID para acceder a tu información privada.</p>

        {biometricError && (
           <div className="flex flex-col items-center gap-3 mb-6">
             <p className="relative text-xs text-white font-bold px-4 py-2 rounded-xl" style={{ background: 'rgba(190,18,60,0.5)', border: '1px solid rgba(251,113,133,0.4)' }} role="alert">Error al verificar identidad. Inténtalo de nuevo.</p>
             <button onClick={logoutUser} className="relative z-10 text-xs text-marca-100 font-medium underline opacity-90 p-2 active:scale-95 transition-transform" aria-label="Volver a inicio de sesión">Acceder con correo y contraseña</button>
           </div>
        )}

        <button onClick={verifyBiometric} className={`btn3d relative z-10 text-marca-700 font-black px-9 py-4 rounded-full uppercase text-sm ${!biometricError ? 'mb-6' : ''}`} style={{ background: 'linear-gradient(180deg,#ffffff,#e6f2f2)', boxShadow: '0 10px 24px rgba(0,0,0,0.3), inset 0 2px 2px rgba(255,255,255,0.9)' }} aria-label="Desbloquear aplicación con biometría">
          Desbloquear
        </button>
      </div>
    );
  }

  return (
    <HashRouter>
      <AppContent user={user} datos={datos} authHook={authHook} invitado={invitado} />
    </HashRouter>
  );
}
