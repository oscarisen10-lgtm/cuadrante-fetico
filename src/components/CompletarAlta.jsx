import { useState } from 'react';
import { User } from 'lucide-react';
import { InputGroup } from './UIComponents';
import CamposEmpresaAlta from './CamposEmpresaAlta';
import { crearDocUsuario } from '../services/firebaseService';
import { nombreDeLaUltimaEntrada } from '../services/socialLogin';
import { perfilDesdeFormulario } from '../utils/perfilAlta';
import { useOtrasEmpresas } from '../hooks/useOtrasEmpresas';
import { URL_PRIVACIDAD } from '../constants/config';
import appLogo from '../../icons/icon-192.webp';

/**
 * "Completa tu alta": quien entra por PRIMERA vez con Google o Apple ya tiene
 * cuenta, pero no perfil. Aquí dice su empresa, rango, tienda y fecha de alta,
 * igual que en el registro con correo (decisión de Óscar, 15-dic-2026: antes se le
 * inventaba un perfil de Supercor y cada cual tenía que arreglarlo en Ajustes).
 *
 * Al guardar, el onSnapshot de useAuth ve el perfil nuevo y esta pantalla se
 * cierra sola. "Salir" cierra la sesión: la cuenta de Google/Apple se queda sin
 * perfil, y la próxima vez que entre se le vuelve a preguntar.
 *
 * @param {{ pendiente: {uid:string, email:string, nombre:string}, onSalir: () => void }} props
 */
export default function CompletarAlta({ pendiente, onSalir }) {
  const otrasEmpresas = useOtrasEmpresas();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  // Apple solo da el nombre la primera vez y Firebase no lo guarda: por eso, si la
  // cuenta no lo trae, se mira lo que devolvió Apple en esta misma entrada.
  const nombreInicial = pendiente.nombre || nombreDeLaUltimaEntrada();

  const enviar = async (e) => {
    e.preventDefault();
    const r = perfilDesdeFormulario(new FormData(e.target), { email: pendiente.email, otrasEmpresas });
    if (r.error) { setError(r.error); return; }
    setError('');
    setGuardando(true);
    try {
      await crearDocUsuario(pendiente.uid, r.perfil);
      // No se baja `guardando`: la pantalla desaparece en cuanto llega el perfil.
    } catch (err) {
      console.error('Completar alta:', err);
      setError('No se ha podido guardar. Comprueba tu conexión e inténtalo otra vez.');
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[140] flex flex-col items-center justify-center p-4 font-sans overflow-hidden text-slate-800 animate-in fade-in" role="dialog" aria-modal="true" aria-label="Completa tu alta" style={{ background: 'radial-gradient(120% 90% at 50% -10%, #ecf9f8 0%, #cdeff0 50%, #a3e2e2 100%)' }}>
      <div className="relative w-full max-w-sm rounded-[2rem] flex flex-col max-h-[95vh] overflow-hidden" style={{ background: '#ffffff', boxShadow: '0 30px 70px -20px rgba(8,80,92,0.45), inset 0 1.5px 1px rgba(255,255,255,0.9)', border: '1px solid rgba(31,175,187,0.15)' }}>
        <div className="p-5 text-center text-white shrink-0 relative overflow-hidden" style={{ background: 'linear-gradient(160deg,#1fafbb,#16a2b3 55%,#0e7f8f)' }}>
          <div className="relative w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-2 overflow-hidden" style={{ background: 'linear-gradient(180deg,#fff,#e6f2f2)', boxShadow: '0 6px 14px rgba(0,0,0,0.2)' }}>
            <img src={appLogo} alt="" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-lg font-black italic uppercase tracking-tight leading-none">Último paso</h1>
          <p className="text-marca-50 text-[12px] font-semibold mt-2 leading-snug">
            Dinos dónde trabajas para calcular tus horas y tus objetivos.
          </p>
        </div>

        <form onSubmit={enviar} className="p-4 flex flex-col overflow-hidden">
          <div className="space-y-3 overflow-y-auto pr-1 scrollbar-hide flex-1 pb-2">
            {pendiente.email && (
              <p className="text-[12px] text-slate-500 text-center leading-snug">
                Has entrado como <span className="font-bold text-slate-700 break-all">{pendiente.email}</span>
              </p>
            )}
            <InputGroup label="Nombre Apellidos" name="fullName" small icon={<User size={14}/>} defaultValue={nombreInicial} maxLength={80} />
            <CamposEmpresaAlta otrasEmpresas={otrasEmpresas} />
          </div>
          <div className="mt-3 space-y-2 shrink-0">
            {/* Aquí y no dentro de la zona que se desplaza: ahí quedaba fuera de la vista. */}
            {error && <div role="alert" className="text-xs text-rose-600 font-bold text-center bg-rose-50 p-3 rounded-lg">{error}</div>}
            <button type="submit" disabled={guardando} className="btn3d sheen w-full text-white font-black py-3 rounded-2xl uppercase text-sm" style={{ background: 'linear-gradient(180deg,#3ec0c4,#16a2b3)', boxShadow: '0 8px 18px rgba(22,162,179,0.4), inset 0 1.5px 1px rgba(255,255,255,0.45)' }}>
              {guardando ? 'Guardando…' : 'Empezar'}
            </button>
            <button type="button" onClick={onSalir} disabled={guardando} className="w-full text-center text-[11px] font-black py-2 uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors">
              Salir sin terminar
            </button>
            <p className="text-center text-[11px] leading-snug text-slate-500">
              Al continuar confirmas que has leído la{' '}
              <a href={URL_PRIVACIDAD} target="_blank" rel="noopener noreferrer" className="font-bold text-marca-700 underline underline-offset-2">política de privacidad</a>.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
