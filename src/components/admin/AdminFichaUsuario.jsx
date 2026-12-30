import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, User, AlertTriangle } from 'lucide-react';
import { cargarFichaUsuario } from '../../services/firebaseService';
import { computeShiftStats } from '../../hooks/useShifts';
import { hasKnownConvenio, tieneObjetivosDeConvenio, resolveTargets } from '../../constants/config';
import { formatStoreName } from '../../constants/stores';
import { formatTotalTime } from '../../utils/dateUtils';
import { haceCuanto, jornadaDeUsuario, horasYMinutos } from '../../utils/adminUsuarios';
import { LoadingLogo } from '../UIComponents';
import { ObjetivosAnio } from '../ObjetivosAnio';
import { PANEL } from './estilos';
import { Contador } from './AdminUI';

const fecha = (valor) => {
  if (!valor) return null;
  if (typeof valor === 'number') return new Date(valor).toLocaleDateString('es-ES');
  const [y, m, d] = String(valor).split('-');
  return d && m && y ? `${d}/${m}/${y}` : String(valor);
};

const PLATAFORMAS = { ios: 'iPhone', android: 'Android', web: 'Web' };

function Dato({ etiqueta, valor }) {
  if (valor === null || valor === undefined || valor === '') return null;
  return (
    <div className="flex justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 shrink-0">{etiqueta}</span>
      <span className="text-xs font-bold text-slate-800 text-right break-words min-w-0">{valor}</span>
    </div>
  );
}

/**
 * AdminFichaUsuario — modo admin: todo lo que hay de un usuario registrado. Sus datos
 * de cuenta y de empresa, la jornada que tiene que hacer al día, sus objetivos del
 * año y lo que lleva hecho este año. Se lee al abrirla (perfil + turnos del año).
 */
export function AdminFichaUsuario() {
  const { uid } = useParams();
  const navigate = useNavigate();
  const anio = new Date().getFullYear();
  const [ficha, setFicha] = useState(undefined); // undefined = cargando, null = no existe
  const [error, setError] = useState(null);

  useEffect(() => {
    let vivo = true;
    setFicha(undefined);
    setError(null);
    cargarFichaUsuario(uid, anio)
      .then((f) => { if (vivo) setFicha(f); })
      .catch((e) => { if (vivo) setError(e?.message || 'No se pudo cargar la ficha.'); });
    return () => { vivo = false; };
  }, [uid, anio]);

  const stats = useMemo(() => {
    if (!ficha) return null;
    const mapa = {};
    ficha.shifts.forEach((s) => { mapa[s.date] = s; });
    return computeShiftStats(ficha.shifts, mapa, ficha.profile, new Date());
  }, [ficha]);

  const volver = () => navigate(-1);
  const p = ficha?.profile;
  const conConvenio = p ? hasKnownConvenio(p) : false;
  const objetivosDeConvenio = p ? tieneObjetivosDeConvenio(p) : false;
  const jornada = p ? jornadaDeUsuario(p, resolveTargets(p)) : null;

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-300 pb-20">
      <button onClick={volver} className="self-start flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-indigo-600 px-1">
        <ArrowLeft size={14} /> Volver
      </button>

      {error && (
        <div className="rounded-3xl p-4 bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-center gap-2" role="alert">
          <AlertTriangle size={14} /> {error}
        </div>
      )}
      {ficha === undefined && !error && <div className="py-10 flex justify-center"><LoadingLogo label="Cargando ficha..." /></div>}
      {ficha === null && <p className="text-xs text-slate-500 text-center py-6">Este usuario ya no existe.</p>}

      {p && (
        <>
          <div className="rounded-[2rem] p-5 text-white flex items-center gap-3" style={{ background: 'linear-gradient(160deg,#6366f1,#4338ca)', boxShadow: '0 14px 30px -14px rgba(67,56,202,0.6)' }}>
            <span className="grid place-items-center w-11 h-11 rounded-2xl shrink-0" style={{ background: 'rgba(255,255,255,0.18)' }}><User size={20} /></span>
            <div className="min-w-0">
              <h2 data-testid="ficha-nombre" className="text-base font-black leading-tight truncate">{p.fullName || '(sin nombre)'}</h2>
              <p className="text-[11px] text-white/75 truncate">{p.email}</p>
            </div>
          </div>

          <div className="rounded-[2rem] px-5 py-3" style={PANEL}>
            <Dato etiqueta="Empresa" valor={p.company ? `${p.company}${conConvenio ? ' (convenio)' : ''}` : 'Sin empresa'} />
            {conConvenio && <Dato etiqueta="Tienda" valor={p.store ? formatStoreName(p.store) : null} />}
            {conConvenio && <Dato etiqueta="Sección" valor={p.section && p.section !== 'Sin especificar' ? p.section : null} />}
            {conConvenio && <Dato etiqueta="Rango" valor={p.rank || 'Sin elegir'} />}
            <Dato etiqueta="Teléfono" valor={p.phone} />
            <Dato etiqueta="Alta en la empresa" valor={fecha(p.fechaAlta) || 'No la ha puesto'} />
            <Dato etiqueta="Cuenta creada" valor={fecha(ficha.altaEnLaApp)} />
            <Dato etiqueta="Última vez" valor={haceCuanto(p.lastActiveAt)} />
            <Dato etiqueta="Dispositivo" valor={[PLATAFORMAS[p.platform], p.appVersion ? `v${p.appVersion}` : null].filter(Boolean).join(' · ') || null} />
          </div>

          <div data-testid="ficha-jornada" className="rounded-[2rem] px-5 py-4" style={PANEL}>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Horas al día</p>
            <p className="text-2xl font-black tracking-tighter text-indigo-700 mt-1">{jornada ? horasYMinutos(jornada.minutos) : '—'}</p>
            <p className="text-[10px] text-slate-500 leading-snug mt-1">
              {!jornada && 'No tiene jornada puesta ni objetivos de horas y días de los que sacarla.'}
              {jornada?.origen === 'puesta' && 'La jornada que ha puesto en Ajustes.'}
              {jornada?.origen === 'media' && `De media: ${resolveTargets(p).horas} h al año entre ${resolveTargets(p).trabajados} días trabajados${objetivosDeConvenio ? ' del convenio' : ''}.`}
            </p>
          </div>

          {stats && (
            <>
              <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-2">Lo que lleva en {anio}</h3>
              <div className="grid grid-cols-2 gap-3">
                <Contador etiqueta="Horas" valor={formatTotalTime(stats.horasTotales)} />
                <Contador etiqueta="Días trabajados" valor={stats.diasTrabajados} />
                <Contador etiqueta="Días libres" valor={stats.diasLibres} />
                <Contador etiqueta="Vacaciones" valor={stats.vacacionesCount} />
                <Contador etiqueta="Domingos y festivos" valor={stats.domingosCount} />
                {conConvenio && <Contador etiqueta="Findes de calidad" valor={stats.findesCalidad} />}
              </div>
              {ficha.shifts.length === 0 && (
                <p className="text-[10px] text-slate-500 px-2">No tiene días apuntados en {anio}.</p>
              )}
              {stats.targets
                ? <ObjetivosAnio user={p} stats={stats} deOtro titulo={objetivosDeConvenio ? 'Objetivos del convenio' : 'Sus objetivos'} />
                : <p className="text-[11px] text-slate-500 px-2">No ha puesto sus objetivos en Ajustes.</p>}
            </>
          )}
        </>
      )}
    </div>
  );
}
