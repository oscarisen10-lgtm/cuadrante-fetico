import React from 'react';
import { Target } from 'lucide-react';
import { StatBar } from './UIComponents';
import { formatTotalTime } from '../utils/dateUtils';
import { tieneFindeLargoDe4Dias, tieneObjetivosDeConvenio } from '../constants/config';

const PANEL = {
  background: 'linear-gradient(180deg,#ffffff,#f8f9fb)',
  boxShadow: '0 14px 34px -16px rgba(30,41,59,0.25), inset 0 1.5px 1px rgba(255,255,255,0.9)',
  border: '1px solid rgba(15,23,42,0.05)',
};

/**
 * ObjetivosAnio — en el Resumen, vista de AÑO: lo hecho en ese año frente a los
 * objetivos del convenio (o los puestos a mano). Es la tarjeta de barras que antes
 * era todo el Resumen; los contadores sueltos van ahora arriba, para cualquier
 * periodo, así que aquí solo quedan las cifras que tienen objetivo.
 * `stats` sale de computeShiftStats para el año que se está viendo.
 */
// `titulo`: para la ficha del modo admin, donde "Tus objetivos" no encaja.
export const ObjetivosAnio = React.memo(function ObjetivosAnio({ user, stats, titulo, deOtro = false }) {
  // Desglose de findes de calidad según el puesto. Algunos puestos (coordinadores de
  // frescos, jefes) tienen finde largo de 4 días (sáb-dom-lun-mar) con reparto
  // 2 cortos / 8 largos; el resto, largo de 3 días (sáb-dom-lun) con reparto 6 cortos / 4 largos.
  const findeLargo4Dias = tieneFindeLargoDe4Dias(user?.rank);
  const calidadLargoLabel = findeLargo4Dias ? "Sáb-Dom-Lun-Mar" : "Sáb-Dom-Lun";

  // Objetivos del usuario (null = empresa no verificada que aún no ha puesto los
  // suyos). Cada métrica sale aquí SOLO si tiene objetivo: la cifra a secas ya está
  // en los contadores de arriba, sin compararla con una cifra que no es la suya.
  const objetivo = (key) => stats.targets?.[key] || 0;
  const sinObjetivos = !stats.targets;

  // ── Objetivos recortados por la fecha de alta ──
  // Quien entró a mitad de año no tiene los topes enteros del convenio, sino su
  // parte proporcional (ver config.proporcionAnual): de alta el 6 de julio son 179
  // de 365 días, y 22 domingos se quedan en 11. `stats.prorrateo` es null cuando el
  // año va completo, que es el caso de casi todo el mundo.
  const prorrateo = stats.prorrateo;
  const conProrrateo = !!prorrateo && !sinObjetivos;
  const anual = (key) => stats.targetsAnuales?.[key] || 0;
  // Aclaración junto a la etiqueta: sin ella, ver un 11 donde el compañero de al
  // lado tiene un 22 se lee como un fallo de la app, no como el convenio aplicado.
  const deAlAnio = (key, sufijo = "") =>
    conProrrateo && anual(key) > 0 && anual(key) !== objetivo(key)
      ? `de ${anual(key)}${sufijo} al año`
      : undefined;
  const fechaLegible = (iso) => {
    const [y, m, d] = String(iso).split('-');
    return d && m && y ? `${d}/${m}/${y}` : iso;
  };

  // El reparto corto/largo se recorta con la MISMA proporción que el objetivo de
  // calidad del que sale; si no, alguien con 5 findes de objetivo vería debajo un
  // desglose de 6 + 4 que suma 10 y no cuadra con su propia barra.
  const recorta = (n) => (conProrrateo ? Math.round(n * prorrateo.proporcion) : n);
  const calidadCortoTarget = recorta(findeLargo4Dias ? 2 : 6);
  const calidadLargoTarget = recorta(findeLargo4Dias ? 8 : 4);

  // El tutorial de las barras habla del convenio: solo se marcan para quien lo tiene.
  // A quien se pone los objetivos a mano se le explican los contadores de arriba
  // (los data-tour "-libre", ver DashboardView y screenTips).
  const conConvenio = tieneObjetivosDeConvenio(user);
  const tour = (id) => (conConvenio ? id : undefined);

  if (sinObjetivos) {
    return (
      <div data-tour="res-sin-objetivos" className="rounded-[2rem] bg-amber-50 border border-amber-200 p-4">
        <p className="text-[9px] font-black text-amber-800 uppercase tracking-widest leading-none mb-1.5">Sin objetivos configurados</p>
        <p className="text-[11px] text-slate-500 font-medium leading-snug">
          {user?.isGuest
            ? 'Pon tus objetivos a mano en Ajustes. Con una cuenta, la app usa los del convenio de tu empresa.'
            : 'Pon tus objetivos en Ajustes, en «Mis Objetivos», y aquí verás cómo vas.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[2rem] p-6 flex flex-col" style={PANEL}>
      <h2 className="text-sm font-black text-slate-800 uppercase italic tracking-widest border-b border-slate-100 pb-3 flex items-center gap-2.5 mb-6 shrink-0">
        <span className="grid place-items-center w-8 h-8 rounded-xl text-white shrink-0" style={{ background: 'linear-gradient(180deg,#3ec0c4,#16a2b3)', boxShadow: '0 4px 10px rgba(22,162,179,0.4), inset 0 1px 1px rgba(255,255,255,0.5)' }}><Target size={16} /></span>
        {titulo || (conConvenio ? 'Objetivos del convenio' : 'Tus objetivos')}
      </h2>
      {conProrrateo && (
        <div data-tour="res-prorrateo" className="rounded-2xl bg-marca-50 border border-marca-200 p-3.5 mb-5 shrink-0">
          <p className="text-[9px] font-black text-marca-800 uppercase tracking-widest leading-none mb-1.5">
            {deOtro ? 'Objetivos ajustados a su alta' : 'Objetivos ajustados a tu alta'}
          </p>
          <p className="text-[11px] text-slate-500 font-medium leading-snug">
            {prorrateo.proporcion === 0
              ? `${deOtro ? 'Entró' : 'Entraste'} el ${fechaLegible(prorrateo.desde)}, así que en ${prorrateo.anio} todavía no ${deOtro ? 'estaba' : 'estabas'} en la empresa.`
              : `${deOtro ? 'Entró' : 'Entraste'} el ${fechaLegible(prorrateo.desde)}: ${deOtro ? 'le' : 'te'} corresponden ${prorrateo.dias} de los ${prorrateo.diasAnio} días de ${prorrateo.anio} (${Math.round(prorrateo.proporcion * 100)}%). Los topes del convenio se reparten en esa misma proporción.`}
          </p>
        </div>
      )}
      <div className="flex-1 flex flex-col justify-between py-2 space-y-5">
        {/* data-tour: puntos que ilumina el tutorial (ver constants/screenTips) */}
        {objetivo('horas') > 0 && (
          <StatBar dataTour={tour("res-horas")} label="Horas Anuales" hint={deAlAnio('horas', 'h')} currentValue={formatTotalTime(stats.horasTotales)} percentage={(stats.horasTotales/objetivo('horas'))*100} totalValue={`${objetivo('horas')}h`} color="bg-marca-500" large={true} />
        )}

        {objetivo('trabajados') > 0 && (
          <StatBar dataTour={tour("res-trabajados")} label="Días Trabajados" hint={deAlAnio('trabajados')} currentValue={stats.diasTrabajados} percentage={(stats.diasTrabajados/objetivo('trabajados'))*100} totalValue={objetivo('trabajados')} color="bg-marca-600" large={true} />
        )}

        {objetivo('libres') > 0 && (
          <StatBar dataTour={tour("res-libres")} label="Días Libres" hint={deAlAnio('libres')} currentValue={stats.diasLibres} percentage={(stats.diasLibres/objetivo('libres'))*100} totalValue={objetivo('libres')} color="bg-marca-400" large={true} />
        )}

        {objetivo('ha') > 0 && (
           <StatBar dataTour="res-ha" label="Días HA" hint={deAlAnio('ha')} currentValue={stats.contadorHA} percentage={(stats.contadorHA/objetivo('ha'))*100} totalValue={objetivo('ha')} color="bg-marca-500" large={true} />
        )}

        {objetivo('calidad') > 0 && (
          <div data-tour="res-calidad">
            <StatBar label="Calidad" hint={deAlAnio('calidad')} currentValue={stats.findesCalidad} percentage={(stats.findesCalidad/objetivo('calidad'))*100} totalValue={objetivo('calidad')} color="bg-marca-600" large={true} />
            <div className="flex gap-3 mt-1.5 ml-1">
              <span className="text-[9px] font-black text-marca-700 uppercase tracking-wider">● Sáb-Dom: {stats.findesCalidadCorto}/{calidadCortoTarget}</span>
              <span className="text-[9px] font-black text-marca-600 uppercase tracking-wider">● {calidadLargoLabel}: {stats.findesCalidadLargo}/{calidadLargoTarget}</span>
            </div>
          </div>
        )}

        {objetivo('domingos') > 0 && (
          <StatBar dataTour={tour("res-domingos")} label="DOMINGOS/FESTIVOS" hint={deAlAnio('domingos')} currentValue={stats.domingosCount} percentage={(stats.domingosCount/objetivo('domingos'))*100} totalValue={objetivo('domingos')} color="bg-marca-500" large={true} />
        )}
      </div>
    </div>
  );
});
