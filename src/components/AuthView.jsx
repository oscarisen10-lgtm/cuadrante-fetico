import { useState } from 'react';
import { User, Lock, Mail, ShieldCheck, KeyRound, X } from 'lucide-react';
import { loginUser, registerUser, resetPassword } from '../services/firebaseService';
import { InputGroup } from './UIComponents';
import CamposEmpresaAlta from './CamposEmpresaAlta';
import BotonesSociales from './BotonesSociales';
import { URL_PRIVACIDAD, URL_SOPORTE } from '../constants/config';
import { useOtrasEmpresas } from '../hooks/useOtrasEmpresas';
import { perfilDesdeFormulario } from '../utils/perfilAlta';
import appLogo from '../../icons/icon-192.webp';

// Registro público abierto. Se puso a `false` una temporada mientras la app estaba
// solo en manos de testers; hoy cualquiera puede crear cuenta, y las de ANGED nacen
// PENDIENTES hasta que un delegado las verifica (ver membership en firestore.rules),
// que es lo que de verdad controla el acceso. Ponerlo a `false` oculta el botón de
// registro en esta pantalla, no cierra el alta por API.
const ALLOW_REGISTRATION = true;

// Longitud mínima de contraseña: 6, el mínimo que acepta Firebase.
//
// La auditoría del 22-ago-2026 (F-12) lo subió a 8 por fuerza bruta, y Óscar lo
// devolvió a 6 el 28-ago-2026: el registro lo hacen compañeros de tienda, muchas
// veces con el delegado delante, y cada requisito extra es gente que se atasca y
// no acaba de darse de alta. Decisión consciente, no un descuido — si se vuelve a
// subir, que sea hablándolo con él.
const MIN_PASSWORD = 6;

const getFriendlyErrorMessage = (error, isRegistering) => {
  if (error.message && error.message.includes("Timeout")) {
    return error.message;
  }
  
  const errorCode = error.code;
  switch (errorCode) {
    // Errores de Registro
    case 'auth/email-already-in-use':
      return 'Este correo ya está registrado. Intenta iniciar sesión.';
    case 'auth/invalid-email':
      return 'El correo electrónico no es válido.';
    case 'auth/operation-not-allowed':
      return 'El registro por correo no está habilitado en el servidor.';
    case 'auth/weak-password':
      return `La contraseña es muy débil. Mínimo ${MIN_PASSWORD} caracteres.`;
      
    // Errores de Login
    case 'auth/wrong-password':
      return 'Contraseña incorrecta.';
    case 'auth/user-not-found':
      return 'No existe ninguna cuenta con este correo.';
    case 'auth/invalid-credential':
      return 'Credenciales incorrectas o la cuenta no existe.';
    case 'auth/user-disabled':
      return 'Esta cuenta ha sido desactivada por el administrador.';
      
    // Errores de Firestore / Permisos
    case 'permission-denied':
      return 'Error de permisos al crear tu perfil. Contacta con soporte.';
      
    default:
      return error.message || (isRegistering ? 'Error al crear la cuenta.' : 'Credenciales incorrectas.');
  }
};

// Desde el 15-dic-2026 la app se usa sin cuenta y esta pantalla ya no es la
// puerta de entrada: se abre ENCIMA de la app (Ajustes o la cabecera) para quien
// quiere tener cuenta, y `onClose` la cierra para seguir sin cuenta.
// `registroInicial` la abre directamente en "crear cuenta".
export default function AuthView({ onClose, registroInicial = false }) {
  const [isRegistering, setIsRegistering] = useState(registroInicial);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [recoveryError, setRecoveryError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  // Fallo al entrar con Google/Apple. Aparte de recoveryError porque ese se borra
  // solo a los pocos segundos, y este tiene que quedarse hasta el siguiente intento.
  const [errorSocial, setErrorSocial] = useState("");
  // Las fijas más las que ha añadido el admin. Solo se leen al abrir el alta: el
  // login no las necesita.
  const otrasEmpresas = useOtrasEmpresas(isRegistering);

  const handleAuth = async (e) => {
    e.preventDefault();
    setErrorSocial("");
    const formData = new FormData(e.target);
    const emailInput = formData.get('email')?.trim().toLowerCase();
    const pass = formData.get('password');

    // Solo se exige la longitud nueva al REGISTRARSE. Al iniciar sesión no: quien
    // creó su cuenta cuando el mínimo eran 6 seguiría entrando con la suya, y
    // rechazársela aquí le dejaría fuera de su propia cuenta sin explicación.
    if (isRegistering && pass.length < MIN_PASSWORD) {
      setRecoveryError(`La contraseña debe tener mínimo ${MIN_PASSWORD} caracteres.`);
      setTimeout(() => setRecoveryError(""), 3000);
      return;
    }

    setIsLoading(true);
    try {
      if (!isRegistering) {
        await loginUser(emailInput, pass);
      } else {
        const confirmPass = formData.get('confirmPassword');
        if (pass !== confirmPass) {
           setRecoveryError("Las contraseñas no coinciden.");
           setIsLoading(false);
           setTimeout(() => setRecoveryError(""), 3000);
           return;
        }

        // Empresa, rango y tienda: lo mismo que pide CompletarAlta a quien entra
        // con Google o Apple (ver utils/perfilAlta.js).
        const alta = perfilDesdeFormulario(formData, { email: emailInput, otrasEmpresas });
        if (alta.error) {
          setRecoveryError(alta.error);
          setIsLoading(false);
          setTimeout(() => setRecoveryError(""), 3000);
          return;
        }
        await registerUser(emailInput, pass, alta.perfil);
      }
    } catch (error) {
      console.error("Auth error details:", error);
      const friendlyMsg = getFriendlyErrorMessage(error, isRegistering);
      setRecoveryError(friendlyMsg);
      // Mantener el error en pantalla más tiempo si es un error de registro (10s) para que el usuario pueda leerlo y decírtelo
      setTimeout(() => setRecoveryError(""), isRegistering ? 10000 : 4000);
    }
    setIsLoading(false);
  };

  const handleRecovery = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const emailInput = formData.get('email')?.trim().toLowerCase();
    setIsLoading(true);
    // MISMA respuesta exista o no la cuenta. Antes se decía "Cuenta no encontrada en
    // la Nube" cuando el email no estaba registrado, así que el formulario servía para
    // averiguar QUIÉN tiene cuenta (el comentario decía lo contrario que el código).
    // El fallo se traga a propósito: si el envío falla de verdad, el usuario
    // simplemente no recibe el correo, que es lo mismo que ve quien no tiene cuenta.
    try {
      await resetPassword(emailInput);
    } catch (error) {
      console.warn("resetPassword:", error?.code || error);
    }
    setRecoveryError("Si ese correo tiene cuenta, te hemos enviado un email para crear una nueva contraseña.");
    setTimeout(() => { setShowForgotModal(false); setRecoveryError(""); }, 4000);
    setIsLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[130] flex flex-col items-center justify-center p-4 font-sans overflow-hidden text-slate-800 animate-in fade-in" role="dialog" aria-modal="true" aria-label={isRegistering ? 'Crear cuenta' : 'Entrar en tu cuenta'} style={{ background: 'radial-gradient(120% 90% at 50% -10%, #ecf9f8 0%, #cdeff0 50%, #a3e2e2 100%)' }}>
      <div className="pointer-events-none absolute -top-16 -left-12 w-72 h-72 rounded-full" style={{ background: 'radial-gradient(circle, rgba(31,175,187,0.25), transparent 70%)' }} />
      <div className="pointer-events-none absolute -bottom-16 -right-12 w-80 h-80 rounded-full" style={{ background: 'radial-gradient(circle, rgba(22,162,179,0.22), transparent 70%)' }} />
      <div className="relative w-full max-w-sm rounded-[2rem] flex flex-col max-h-[95vh] overflow-hidden" style={{ background: '#ffffff', boxShadow: '0 30px 70px -20px rgba(8,80,92,0.45), inset 0 1.5px 1px rgba(255,255,255,0.9)', border: '1px solid rgba(31,175,187,0.15)' }}>
        <div className="p-5 text-center text-white shrink-0 relative z-10 overflow-hidden" style={{ background: 'linear-gradient(160deg,#1fafbb,#16a2b3 55%,#0e7f8f)' }}>
          <div className="pointer-events-none absolute -top-8 -right-4 w-32 h-32 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.2), transparent 70%)' }} />
          {onClose && (
            <button type="button" onClick={onClose} className="absolute top-3 right-3 z-10 p-2 rounded-full bg-white/15 text-white active:scale-90 transition-transform" aria-label="Cerrar y seguir sin cuenta"><X size={18} /></button>
          )}
          <div className="relative w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-2 shrink-0 overflow-hidden" style={{ background: 'linear-gradient(180deg,#fff,#e6f2f2)', boxShadow: '0 6px 14px rgba(0,0,0,0.2), inset 0 1px 1px rgba(255,255,255,0.9)' }}>
            <img src={appLogo} alt="Mi Cuadrante" className="w-full h-full object-cover" />
          </div>
          <h1 className="relative text-lg font-black italic uppercase tracking-tight leading-none">Mi Cuadrante</h1>
          <p className="relative text-marca-100 text-[9px] uppercase font-bold tracking-[0.25em] mt-1.5">{isRegistering ? 'Crea tu cuenta' : 'Entra en tu cuenta'}</p>
        </div>

        <form onSubmit={handleAuth} className="p-4 flex flex-col overflow-hidden relative z-0">
          <div className="space-y-3 overflow-y-auto pr-1 scrollbar-hide flex-1 pb-2">
            {/* Arriba del todo y en los dos modos: con Google o Apple da igual
                entrar que crear cuenta (si es nueva, luego se le pide la empresa). */}
            <BotonesSociales ocupado={isLoading} onOcupado={setIsLoading} onError={setErrorSocial} />
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-slate-400" aria-hidden="true">
              <span className="flex-1 h-px bg-slate-200" />o con tu correo<span className="flex-1 h-px bg-slate-200" />
            </div>
            {isRegistering && ALLOW_REGISTRATION ? (
              <>
                <InputGroup label="Nombre Apellidos" name="fullName" small icon={<User size={14}/>} />
                <InputGroup label="Email" name="email" type="email" small icon={<Mail size={14}/>} />
                <CamposEmpresaAlta otrasEmpresas={otrasEmpresas} />
                <InputGroup label={`Contraseña (mín. ${MIN_PASSWORD})`} name="password" type="password" minLength={MIN_PASSWORD} small icon={<Lock size={14}/>} />
                <InputGroup label="Repetir Contraseña" name="confirmPassword" type="password" minLength={MIN_PASSWORD} small icon={<ShieldCheck size={14}/>} />
              </>
            ) : (
              <div className="space-y-4 py-2 flex flex-col">
                <InputGroup label="Correo Electrónico" name="email" type="email" icon={<Mail size={14}/>} />
                <InputGroup label="Contraseña" name="password" type="password" minLength={6} icon={<Lock size={14}/>} />
                <button type="button" onClick={() => setShowForgotModal(true)} className="text-center text-xs font-black text-slate-400 uppercase tracking-tighter hover:text-marca-600 transition-colors mt-3">
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            )}
          </div>
          <div className="mt-4 space-y-2 shrink-0">
            {/* Fuera de la zona que se desplaza y en los dos modos: antes solo se
                pintaba al ENTRAR, y los errores del registro ("las contraseñas no
                coinciden", "este correo ya está registrado"…) no los veía nadie. */}
            {(errorSocial || recoveryError) && (
              <div role="alert" className="text-xs text-rose-500 font-bold text-center bg-rose-50 p-3 rounded-lg">{errorSocial || recoveryError}</div>
            )}
            <button type="submit" disabled={isLoading} className="btn3d sheen w-full text-white font-black py-3 rounded-2xl uppercase text-sm" style={{ background: 'linear-gradient(180deg,#3ec0c4,#16a2b3)', boxShadow: '0 8px 18px rgba(22,162,179,0.4), inset 0 1.5px 1px rgba(255,255,255,0.45)' }}>
              {isLoading ? 'CONECTANDO...' : (isRegistering && ALLOW_REGISTRATION ? 'CREAR CUENTA' : 'ENTRAR')}
            </button>

            {ALLOW_REGISTRATION && (
              <button 
                type="button" 
                onClick={() => { setIsRegistering(!isRegistering); setRecoveryError(""); setErrorSocial(""); }} 
                className={`w-full text-center text-xs font-black py-2.5 rounded-xl uppercase transition-all mt-2 active:scale-95 tracking-wider ${
                  isRegistering 
                    ? 'text-slate-500 bg-slate-100 hover:bg-slate-200' 
                    : 'text-marca-700 bg-marca-50 border border-marca-200 hover:bg-marca-100/70 shadow-sm'
                }`}
              >
                {isRegistering ? 'Ya tengo cuenta: entrar' : '¿No tienes cuenta? Créala aquí'}
              </button>
            )}

            {onClose && (
              <button type="button" onClick={onClose} className="w-full text-center text-[11px] font-black py-2 uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors">
                Seguir sin cuenta
              </button>
            )}

            {/* La política tiene que poder leerse ANTES de dar los datos (RGPD art. 13)
                y desde dentro de la app (Apple 5.1.1, Google Play). Al registrarse se
                dice explícitamente; al entrar basta con el enlace. */}
            <p className="text-center text-[11px] leading-snug text-slate-500 pt-1">
              {isRegistering && ALLOW_REGISTRATION && 'Al crear la cuenta confirmas que has leído la '}
              <a href={URL_PRIVACIDAD} target="_blank" rel="noopener noreferrer" className="font-bold text-marca-700 underline underline-offset-2">
                {isRegistering && ALLOW_REGISTRATION ? 'política de privacidad' : 'Política de privacidad'}
              </a>
              {isRegistering && ALLOW_REGISTRATION ? '.' : (
                <>
                  {' · '}
                  <a href={URL_SOPORTE} target="_blank" rel="noopener noreferrer" className="font-bold text-marca-700 underline underline-offset-2">Soporte</a>
                </>
              )}
            </p>

          </div>
        </form>
      </div>

      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in">
          <div className="rounded-[2rem] p-5 w-full max-w-sm relative animate-in zoom-in-95" style={{ background: 'linear-gradient(180deg,#ffffff,#f4f6f7)', boxShadow: '0 24px 60px rgba(0,0,0,0.4), inset 0 1.5px 1px rgba(255,255,255,0.9)', border: '1px solid rgba(0,0,0,0.05)' }}>
              <button onClick={() => { setShowForgotModal(false); setRecoveryError(""); }} className="absolute top-4 right-4 text-slate-300 hover:text-slate-500"><X size={20} /></button>
              <div className="mx-auto mb-2 grid place-items-center w-14 h-14 rounded-2xl text-white" style={{ background: 'linear-gradient(180deg,#3ec0c4,#16a2b3)', boxShadow: '0 6px 14px rgba(22,162,179,0.4), inset 0 1px 1px rgba(255,255,255,0.45)' }}><KeyRound size={26}/></div>
              <h3 className="text-base font-black text-center text-slate-800 mb-1 italic uppercase leading-none">Recuperar Acceso</h3>
              <p className="text-center text-slate-500 text-[10px] mb-4 uppercase font-bold tracking-tight">Recibirás un email seguro para cambiar contraseña</p>
              <form onSubmit={handleRecovery} className="space-y-4">
                  <InputGroup label="Email Registrado" name="email" type="email" icon={<Mail size={14}/>} />
                  {recoveryError && <div className={`p-1.5 rounded text-center text-[9px] font-black uppercase ${recoveryError.includes('Éxito') ? 'bg-marca-50 text-marca-700' : 'bg-rose-50 text-rose-600'}`}>{recoveryError}</div>}
                  <button type="submit" disabled={isLoading} className="btn3d w-full text-white font-black py-3 rounded-2xl uppercase text-xs mt-2" style={{ background: 'linear-gradient(180deg,#3ec0c4,#16a2b3)', boxShadow: '0 7px 16px rgba(22,162,179,0.4), inset 0 1.5px 1px rgba(255,255,255,0.45)' }}>
                    {isLoading ? 'ENVIANDO...' : 'ENVIAR EMAIL DE RECUPERACIÓN'}
                  </button>
              </form>
          </div>
        </div>
      )}
    </div>
  );
}
