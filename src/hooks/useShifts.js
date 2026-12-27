import { useMemo } from 'react';
import { getFormattedDate } from '../utils/dateUtils';
import { resolveTargets, tieneFindeLargoDe4Dias, proporcionAnual, prorratearTargets, jornadaDiariaDe } from '../constants/config';
import { isHoliday } from '../utils/holidayUtils';

/**
 * Recuento día a día de una lista de turnos. Lo usan el Resumen anual del convenio
 * (computeShiftStats) y el de cualquier periodo (contarPeriodo), para que año, mes y
 * semana cuenten EXACTAMENTE igual. Traído de la app nueva el 15-dic-2026.
 * @param {Array} dias  Turnos [{date:'YYYY-MM-DD', type, hours, isHA, turn}]
 * @param {Object} user Perfil (para los festivos y la jornada diaria)
 */
export const contarDias = (dias, user) => {
  let horasTotales = 0;
  let contadorHA = 0;
  let vacacionesCount = 0;
  let domingosCount = 0;
  let diasTrabajados = 0;
  let diasLibres = 0;
  // Por separado, para quien usa la app sin cuenta (decisión de Óscar, 15-dic-2026):
  // domingos por un lado y festivos por otro (el convenio de ANGED los cuenta juntos,
  // en domingosCount). Un festivo que cae en domingo cuenta en los dos: es las dos cosas.
  let domingosTrabajados = 0;
  let festivosTrabajados = 0;
  // Saldo de horas (bolsa de horas), también sin cuenta: cada día trabajado se compara
  // con su jornada diaria. Lo que pasa de ella son horas hechas DE MÁS; lo que falta,
  // horas DEVUELTAS (el jefe le dice "hoy vete antes y estamos en paz"). El saldo es la
  // resta: en positivo se las deben, en negativo las debe él. Va en minutos enteros
  // para que 5h55 + 3h05 contra 4h30 den 0 justo, sin restos de coma flotante.
  let minutosDeMas = 0;
  let minutosDevueltos = 0;
  const minutosJornada = Math.round(jornadaDiariaDe(user) * 60);

  dias.forEach(s => {
    // BAJA ('sick'): guarda la jornada que el cuadrante tenía PROGRAMADA, no la que
    // se trabajó. En ANGED esa jornada cuenta igual para el cómputo anual aunque no
    // se llegara a trabajar por estar de baja, así que suma exactamente como un día
    // trabajado: horas, días, HA y domingo/festivo.
    //
    // Se exige `hours > 0` a propósito: las bajas ANTIGUAS (el tipo 'sick' existía en
    // el modelo pero ninguna pantalla lo creaba) no llevan horas ni turno, y contarlas
    // como día trabajado inventaría jornadas que nadie registró.
    const bajaProgramada = s.type === 'sick' && s.turn !== 'rest' && (s.hours || 0) > 0;
    // Y si lo programado era un día libre, la baja suma día libre.
    const bajaEnDiaLibre = s.type === 'sick' && s.turn === 'rest';

    if (s.type === 'work' || bajaProgramada) {
      diasTrabajados += 1;
      horasTotales += (s.hours || 0);
      if (s.isHA) contadorHA += 1;
      const [y, m, d] = s.date.split('-');
      const dayOfWeek = new Date(y, m - 1, d).getDay();
      const isHolidayDay = isHoliday(s.date, user);
      if (dayOfWeek === 0 || isHolidayDay) domingosCount += 1;
      if (dayOfWeek === 0) domingosTrabajados += 1;
      if (isHolidayDay) festivosTrabajados += 1;
      // Solo lo TRABAJADO: la baja guarda la jornada programada, no horas hechas.
      if (s.type === 'work') {
        const diferencia = Math.round((s.hours || 0) * 60) - minutosJornada;
        if (diferencia > 0) minutosDeMas += diferencia;
        else minutosDevueltos -= diferencia;
      }
    }
    if (s.type === 'vacation') vacacionesCount += 1;
    if (s.type === 'rest' || bajaEnDiaLibre) diasLibres += 1;
  });

  return {
    horasTotales, contadorHA, vacacionesCount, domingosCount, diasTrabajados, diasLibres,
    domingosTrabajados, festivosTrabajados,
    horasDeMas: minutosDeMas / 60,
    horasDevueltas: minutosDevueltos / 60,
    saldoHoras: (minutosDeMas - minutosDevueltos) / 60,
  };
};

/**
 * Contadores de un periodo cualquiera (año, mes, semana…): los días entre `desde` y
 * `hasta`, los dos incluidos, en formato 'YYYY-MM-DD'.
 */
export const contarPeriodo = (shifts, user, desde, hasta) =>
  contarDias(
    shifts.filter((s) => typeof s?.date === 'string' && s.date >= desde && s.date <= hasta),
    user
  );

/**
 * Cálculo PURO de las estadísticas del convenio a partir de los turnos. Se extrae del
 * hook para poder testearlo sin React (ver tests/unit/shiftStats.test.js). No usa estado
 * ni efectos: mismas entradas → misma salida.
 * @param {Array} shifts   Turnos [{date:'YYYY-MM-DD', type, hours, isHA}]
 * @param {Object} shiftsMap  Índice date -> turno (para los findes de calidad)
 * @param {Object} user     Perfil (company, rank, store)
 * @param {Date} [now]      Fecha de referencia (inyectable para tests deterministas)
 */
export const computeShiftStats = (shifts, shiftsMap, user, now = new Date()) => {
  const year = now.getFullYear();

  // SOLO los turnos del año de `now` (auditoría 25-oct-2026, H-02). El Resumen recibe
  // la ventana de 12 meses MÓVILES que carga useAuth, que empieza en el mismo mes del
  // año anterior: sin este filtro, "Horas anuales", "Días trabajados" y compañía
  // sumaban también los turnos de ese año anterior. Hasta octubre de 2026 casi nadie
  // tenía datos de 2025 y no se notaba, pero el 1 de enero de 2027 la ventana abarca
  // todo 2026 y los contadores arrancarían el año llenos. El cálculo de findes de
  // calidad de abajo ya iba del 1 de enero a `now`; ahora todo usa el mismo año.
  // El PDF ya filtraba antes de llamar aquí (CalendarView): para él no cambia nada.
  const prefijoAnio = `${year}-`;
  const delAnio = shifts.filter((s) => typeof s?.date === 'string' && s.date.startsWith(prefijoAnio));

  const {
    horasTotales: horasTotalesDecimal, contadorHA, vacacionesCount, domingosCount, diasTrabajados, diasLibres,
  } = contarDias(delAnio, user);
  let findesCalidad = 0;
  let findesCalidadCorto = 0;
  let findesCalidadLargo = 0;

  const start = new Date(year, 0, 1);
  const end = now;
  // Algunos puestos (coordinadores de frescos, jefes) tienen finde de calidad largo de
  // 4 días (sábado + domingo + lunes + martes). El resto, de 3 (hasta el lunes).
  const findeLargo4Dias = tieneFindeLargoDe4Dias(user?.rank || "Personal de fresco");
  let current = new Date(start);
  while (current <= end) {
    if (current.getDay() === 6) {
      const satStr = getFormattedDate(current);
      const sunDate = new Date(current);
      sunDate.setDate(current.getDate() + 1);
      const sunStr = getFormattedDate(sunDate);
      const monDate = new Date(current);
      monDate.setDate(current.getDate() + 2);
      const monStr = getFormattedDate(monDate);
      const satS = shiftsMap[satStr];
      const sunS = shiftsMap[sunStr];
      const monS = shiftsMap[monStr];
      if (satS?.type === 'rest' && sunS?.type === 'rest') {
        findesCalidad++;
        const lunesLibre = monS?.type === 'rest';
        let esLargo = lunesLibre;
        if (findeLargo4Dias) {
          // Estos puestos exigen también el martes libre para el finde largo.
          const tueDate = new Date(current);
          tueDate.setDate(current.getDate() + 3);
          const tueS = shiftsMap[getFormattedDate(tueDate)];
          esLargo = lunesLibre && tueS?.type === 'rest';
        }
        if (esLargo) {
          findesCalidadLargo++;
        } else {
          findesCalidadCorto++;
        }
      }
    }
    current.setDate(current.getDate() + 1);
  }

  // Empresa de ANGED → objetivos de su convenio. Empresa no verificada → los que
  // haya escrito el usuario a mano, o null si aún no ha puesto ninguno (el
  // Resumen lo detecta y se pinta en modo simple, sin barras de progreso).
  const targetsAnuales = resolveTargets(user);

  // Y si entró a mitad de ESTE año, no le corresponden enteros: se recortan a los
  // días que lleva de alta (ver config.proporcionAnual). El año se toma de `now`,
  // que en el PDF es el año exportado, no necesariamente el actual.
  const prorrateo = proporcionAnual(user?.fechaAlta, year);
  const userRules = prorrateo ? prorratearTargets(targetsAnuales, prorrateo.proporcion) : targetsAnuales;

  return {
    horasTotales: horasTotalesDecimal,
    contadorHA,
    findesCalidad,
    findesCalidadCorto,
    findesCalidadLargo,
    vacacionesCount,
    domingosCount,
    diasTrabajados,
    diasLibres,
    targets: userRules,
    // Objetivos SIN recortar y el detalle del prorrateo (null si va a año completo).
    // El Resumen los necesita para poder explicar por qué el tope no es el del
    // convenio: ver un 11 donde el compañero tiene un 22 parece un fallo de la app.
    targetsAnuales,
    prorrateo
  };
};

// Índice fecha -> turno, para la Agenda y para los findes de calidad. Las cifras del
// Resumen ya no salen de aquí: las calcula el propio Resumen para el año, mes o
// semana que se esté viendo (ver DashboardView).
export const useShifts = (shifts) => {
  const shiftsMap = useMemo(() => {
    const map = {};
    shifts.forEach(s => { map[s.date] = s; });
    return map;
  }, [shifts]);

  return { shiftsMap };
};
