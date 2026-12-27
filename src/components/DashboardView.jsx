import React, { useCallback, useMemo, useState } from 'react';
import { Briefcase, Coffee, Plane, Sun, HardHat, PartyPopper, Timer } from 'lucide-react';
import { formatTotalTime } from '../utils/dateUtils';
import { hasKnownConvenio } from '../constants/config';
import { computeShiftStats, contarPeriodo } from '../hooks/useShifts';
import { periodoDe, moverReferencia, esPeriodoActual, etiquetaHoras, mesInicioVentana } from '../utils/periodos';
import { SelectorPeriodo } from './SelectorPeriodo';
import { ObjetivosAnio } from './ObjetivosAnio';

// Saldo de horas con su signo: "+1h 25m" se lo deben, "−1h 25m" lo debe él.
const conSigno = (horas) => {
  const minutos = Math.round(horas * 60);
  if (minutos === 0) return '0h 0m';
  return `${minutos > 0 ? '+' : '−'}${formatTotalTime(Math.abs(minutos) / 60)}`;
};

const PANEL = {
  background: 'linear-gradient(180deg,#ffffff,#f8f9fb)',
  boxShadow: '0 14px 34px -16px rgba(30,41,59,0.25), inset 0 1.5px 1px rgba(255,255,255,0.9)',
  border: '1px solid rgba(15,23,42,0.05)',
};
const BURBUJA = {
  background: 'linear-gradient(180deg,#cdeff0,#a3e2e2)',
  boxShadow: '0 3px 8px rgba(22,162,179,0.25), inset 0 1px 1px rgba(255,255,255,0.7)',
};

/**
 * Resumen por AÑO, MES o SEMANA, como en la app nueva (decisión de Óscar, 15-dic-2026;
 * hasta entonces era solo el año en curso). Arriba el periodo, luego las horas en
 * grande y cuatro contadores, que cuentan igual en cualquier periodo (contarPeriodo).
 * En la vista de año, además, los objetivos del convenio o los puestos a mano.
 *
 * Las Noticias (y con ellas el aviso para activar las notificaciones, que solo
 * servían para eso) se quitaron el 15-dic-2026: el Resumen es solo el del usuario.
 */
export const DashboardView = React.memo(function DashboardView({ user, shifts, shiftsMap }) {
  // El cuadrante de ECI aún no está modelado, así que sus cifras no significarían nada.
  // Solo aplica al ECI de verdad: si alguien de fuera escribió "ECI" a mano en su
  // empresa, es otra cosa y su resumen se pinta con normalidad (sin objetivos).
  const esECI = hasKnownConvenio(user) && user?.company === "ECI";

  const [vista, setVista] = useState('anio');
  // Fecha que decide qué año / mes / semana se ve; las flechas la mueven.
  const [referencia, setReferencia] = useState(() => new Date());
  const hoy = new Date();
  const periodo = periodoDe(vista, referencia);
  const actual = esPeriodoActual(vista, referencia, hoy);

  // Con cuenta solo se bajan de la nube los últimos 12 meses (ver useAuth): un periodo
  // que empiece antes saldría a cero, o a medias, sin estarlo. Sin cuenta todo está en
  // el móvil y no hay límite.
  const limite = user?.isGuest ? null : `${mesInicioVentana(hoy)}-01`;
  const puedeAtras = !limite || periodoDe(vista, moverReferencia(vista, referencia, -1)).desde >= limite;

  const stats = useMemo(
    () => contarPeriodo(shifts, user, periodo.desde, periodo.hasta),
    [shifts, user, periodo.desde, periodo.hasta]
  );
  // Objetivos: solo tienen sentido para el año entero. El año en curso se cuenta hasta
  // hoy (los findes de calidad); uno pasado o futuro, hasta el 31 de diciembre.
  const anioVisto = referencia.getFullYear();
  const anual = useMemo(() => {
    if (vista !== 'anio') return null;
    const ahora = new Date();
    const fin = anioVisto === ahora.getFullYear() ? ahora : new Date(anioVisto, 11, 31);
    return computeShiftStats(shifts, shiftsMap, user, fin);
  }, [vista, anioVisto, shifts, shiftsMap, user]);

  // Al cambiar de vista se vuelve al periodo en curso.
  const cambiarVista = useCallback((v) => { setVista(v); setReferencia(new Date()); }, []);
  const mover = useCallback((pasos) => setReferencia((r) => moverReferencia(vista, r, pasos)), [vista]);
  const irAHoy = useCallback(() => setReferencia(new Date()), []);

  // El tutorial explica los contadores a quien no tiene convenio (sus objetivos, si
  // los tiene, se los pone él); a quien lo tiene, las barras de ObjetivosAnio. Los
  // pasos `optional` de screenTips se caen solos si su elemento no está.
  const libre = (id) => (hasKnownConvenio(user) ? undefined : `${id}-libre`);
  // Sin cuenta (decisión de Óscar, 15-dic-2026): domingos y festivos por separado y
  // el saldo de horas sobre la jornada diaria que pone en Ajustes (ver contarDias).
  // Con cuenta siguen juntos, que es como los cuenta el convenio de ANGED.
  const contadores = user?.isGuest ? [
    { etiqueta: 'Días trabajados', valor: stats.diasTrabajados, Icono: Briefcase, tour: 'res-trabajados-libre' },
    { etiqueta: 'Días libres', valor: stats.diasLibres, Icono: Coffee, tour: 'res-libres-libre' },
    { etiqueta: 'Domingos', valor: stats.domingosTrabajados, Icono: Sun, tour: 'res-domingos-invitado' },
    { etiqueta: 'Festivos', valor: stats.festivosTrabajados, Icono: PartyPopper, tour: 'res-festivos-invitado' },
    { etiqueta: 'Vacaciones', valor: stats.vacacionesCount, Icono: Plane },
    {
      etiqueta: 'Saldo de horas', valor: conSigno(stats.saldoHoras), Icono: Timer, tour: 'res-saldo-invitado', texto: true,
      detalle: [`De más: ${formatTotalTime(stats.horasDeMas)}`, `Devueltas: ${formatTotalTime(stats.horasDevueltas)}`],
    },
  ] : [
    { etiqueta: 'Días trabajados', valor: stats.diasTrabajados, Icono: Briefcase, tour: libre('res-trabajados') },
    { etiqueta: 'Días libres', valor: stats.diasLibres, Icono: Coffee, tour: libre('res-libres') },
    { etiqueta: 'Vacaciones', valor: stats.vacacionesCount, Icono: Plane },
    { etiqueta: 'Domingos y festivos', valor: stats.domingosCount, Icono: Sun, tour: libre('res-domingos') },
  ];

  if (esECI) {
    return (
      <div className="flex flex-col animate-in fade-in duration-300 gap-5 pb-20">
        <div className="rounded-[2rem] p-6 flex flex-col items-center justify-center min-h-[300px] text-center" style={PANEL}>
          <span className="grid place-items-center w-14 h-14 rounded-2xl text-white mb-4" style={{ background: 'linear-gradient(180deg,#fbbf24,#d97706)', boxShadow: '0 6px 14px rgba(217,119,6,0.35), inset 0 1px 1px rgba(255,255,255,0.5)' }}><HardHat size={26} /></span>
          <h2 className="text-sm font-black text-slate-800 uppercase italic tracking-widest">En construcción</h2>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-2 max-w-[15rem]">
            El resumen del calendario para El Corte Inglés estará disponible próximamente
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col animate-in fade-in duration-300 gap-4 pb-20">
      <SelectorPeriodo
        vista={vista}
        titulo={periodo.titulo}
        actual={actual}
        puedeAtras={puedeAtras}
        onVista={cambiarVista}
        onMover={mover}
        onHoy={irAHoy}
      />

      {/* Las horas en grande, en el turquesa de la cabecera. */}
      <div
        data-tour={libre('res-horas')}
        className="rounded-[2rem] p-6 relative overflow-hidden text-white"
        style={{ background: 'linear-gradient(160deg, #7fd3bd 0%, #16a2b3 55%, #0e7f8f 100%)', boxShadow: '0 14px 30px -12px rgba(14,127,143,0.55), inset 0 2px 2px rgba(255,255,255,0.3)' }}
      >
        <div className="pointer-events-none absolute -top-12 -right-8 w-48 h-48 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.22), transparent 70%)' }} />
        <p className="relative text-[10px] font-black uppercase tracking-widest text-white/85">{etiquetaHoras(vista, referencia, hoy)}</p>
        <p className="relative text-4xl font-black mt-1.5 leading-none" style={{ textShadow: '0 2px 3px rgba(0,0,0,0.18)' }}>{formatTotalTime(stats.horasTotales)}</p>
        <p className="relative text-xs font-bold text-white/85 mt-2">
          {stats.diasTrabajados === 1 ? '1 día trabajado' : `${stats.diasTrabajados} días trabajados`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {contadores.map(({ etiqueta, valor, Icono, tour, texto, detalle }) => (
          <div key={etiqueta} data-tour={tour} className="rounded-3xl p-4 flex flex-col" style={PANEL}>
            <span className="grid place-items-center w-9 h-9 rounded-xl text-marca-800" style={BURBUJA}><Icono size={17} /></span>
            {/* Las horas ("12h 30m") son más largas que un número de días: un punto menos. */}
            <span className={`${texto ? 'text-2xl' : 'text-3xl'} font-black text-marca-800 mt-3 leading-none whitespace-nowrap`}>{valor}</span>
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-wide mt-1.5 leading-tight">{etiqueta}</span>
            {detalle?.map((linea) => (
              <span key={linea} className="text-[10px] font-bold text-slate-400 leading-tight mt-1 whitespace-nowrap">{linea}</span>
            ))}
          </div>
        ))}
      </div>

      {anual && <ObjetivosAnio user={user} stats={anual} />}
    </div>
  );
});
