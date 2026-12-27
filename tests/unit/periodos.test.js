// Test UNITARIO de los periodos del Resumen (año / mes / semana) y sus contadores.
// Traído de la app nueva (15-dic-2026), donde se escribió para la misma lógica. npm test
import { describe, expect, test } from 'vitest';
import {
  esPeriodoActual, etiquetaHoras, lunesDe, moverReferencia, periodoDe, mesInicioVentana,
} from '../../src/utils/periodos.js';
import { computeShiftStats, contarPeriodo } from '../../src/hooks/useShifts.js';

const dia = (a, m, d) => new Date(a, m - 1, d);

describe('periodoDe', () => {
  test('año', () => {
    expect(periodoDe('anio', dia(2026, 12, 2))).toEqual({ desde: '2026-01-01', hasta: '2026-12-31', titulo: '2026' });
  });
  test('mes, con su último día (febrero normal, bisiesto, meses de 30 y 31)', () => {
    expect(periodoDe('mes', dia(2026, 12, 2))).toEqual({ desde: '2026-12-01', hasta: '2026-12-31', titulo: 'Diciembre 2026' });
    expect(periodoDe('mes', dia(2027, 2, 10)).hasta).toBe('2027-02-28');
    expect(periodoDe('mes', dia(2028, 2, 10)).hasta).toBe('2028-02-29');
    expect(periodoDe('mes', dia(2026, 11, 30)).hasta).toBe('2026-11-30');
  });
  test('semana de lunes a domingo', () => {
    expect(periodoDe('semana', dia(2026, 12, 2))).toEqual({ desde: '2026-11-30', hasta: '2026-12-06', titulo: '30 nov – 6 dic 2026' });
  });
  test('un domingo pertenece a la semana que empezó el lunes anterior', () => {
    expect(periodoDe('semana', dia(2026, 12, 6)).desde).toBe('2026-11-30');
    expect(periodoDe('semana', dia(2026, 11, 30)).desde).toBe('2026-11-30');
  });
  test('semana que cruza de año: se dicen los dos años', () => {
    expect(periodoDe('semana', dia(2026, 12, 31))).toEqual({
      desde: '2026-12-28', hasta: '2027-01-03', titulo: '28 dic 2026 – 3 ene 2027',
    });
  });
});

describe('moverReferencia', () => {
  test('año y mes', () => {
    expect(periodoDe('anio', moverReferencia('anio', dia(2026, 12, 2), -1)).titulo).toBe('2025');
    expect(periodoDe('mes', moverReferencia('mes', dia(2026, 12, 2), 1)).titulo).toBe('Enero 2027');
  });
  test('del 31 de enero, un mes más es febrero (no marzo)', () => {
    expect(periodoDe('mes', moverReferencia('mes', dia(2027, 1, 31), 1)).titulo).toBe('Febrero 2027');
  });
  test('semana anterior y siguiente', () => {
    expect(periodoDe('semana', moverReferencia('semana', dia(2026, 12, 2), -1)).desde).toBe('2026-11-23');
    expect(periodoDe('semana', moverReferencia('semana', dia(2026, 12, 2), 5)).desde).toBe('2027-01-04');
  });
  test('lunesDe en el cambio de hora (29-mar-2026) no se descuadra', () => {
    expect(periodoDe('semana', dia(2026, 3, 29)).desde).toBe('2026-03-23');
    expect(lunesDe(dia(2026, 3, 30)).getDate()).toBe(30);
  });
});

describe('periodo en curso y etiqueta de horas', () => {
  const hoy = dia(2026, 12, 2);
  test('esPeriodoActual', () => {
    expect(esPeriodoActual('semana', dia(2026, 12, 6), hoy)).toBe(true);
    expect(esPeriodoActual('semana', dia(2026, 12, 7), hoy)).toBe(false);
    expect(esPeriodoActual('mes', dia(2026, 12, 31), hoy)).toBe(true);
  });
  test('etiquetas', () => {
    expect(etiquetaHoras('anio', hoy, hoy)).toBe('Horas trabajadas en 2026');
    expect(etiquetaHoras('mes', hoy, hoy)).toBe('Horas trabajadas este mes');
    expect(etiquetaHoras('mes', dia(2026, 10, 5), hoy)).toBe('Horas trabajadas en Octubre 2026');
    expect(etiquetaHoras('semana', hoy, hoy)).toBe('Horas trabajadas esta semana');
  });
});

describe('mesInicioVentana (lo que se baja de la nube)', () => {
  test('12 meses atrás, mismo mes', () => {
    expect(mesInicioVentana(dia(2026, 12, 15))).toBe('2025-12');
    expect(mesInicioVentana(dia(2027, 1, 5))).toBe('2026-01');
  });
});

describe('contarPeriodo', () => {
  const turnos = [
    { date: '2026-11-29', type: 'work', hours: 7, isHA: false },          // domingo, semana anterior
    { date: '2026-11-30', type: 'work', hours: 6.75, isHA: false },       // lunes
    { date: '2026-12-01', type: 'vacation', hours: 0, isHA: false },
    { date: '2026-12-02', type: 'rest', hours: 0, isHA: false },
    { date: '2026-12-03', type: 'sick', hours: 7, isHA: false, turn: 'morning' }, // baja con jornada: cuenta como trabajado
    { date: '2026-12-05', type: 'sick', hours: 0, isHA: false, turn: 'rest' },    // baja en día libre: cuenta libre
    { date: '2026-12-06', type: 'work', hours: 5, isHA: false },          // domingo
    { date: '2026-12-08', type: 'work', hours: 8, isHA: false },          // martes, Inmaculada (festivo nacional)
  ];

  test('semana del 30 nov al 6 dic: bordes incluidos y reglas de la baja', () => {
    expect(contarPeriodo(turnos, {}, '2026-11-30', '2026-12-06')).toMatchObject({
      horasTotales: 6.75 + 7 + 5, contadorHA: 0, vacacionesCount: 1, domingosCount: 1, diasTrabajados: 3, diasLibres: 2,
      domingosTrabajados: 1, horasDeMas: 0,
    });
  });

  test('mes de diciembre: el festivo cuenta como domingo/festivo', () => {
    const r = contarPeriodo(turnos, {}, '2026-12-01', '2026-12-31');
    expect(r.diasTrabajados).toBe(3);
    expect(r.domingosCount).toBe(2);
  });

  test('el año completo da lo mismo que el Resumen anual de siempre (computeShiftStats)', () => {
    const anual = computeShiftStats(turnos, Object.fromEntries(turnos.map((t) => [t.date, t])), {}, dia(2026, 12, 31));
    const r = contarPeriodo(turnos, {}, '2026-01-01', '2026-12-31');
    expect(r.horasTotales).toBe(anual.horasTotales);
    expect(r.diasTrabajados).toBe(anual.diasTrabajados);
    expect(r.diasLibres).toBe(anual.diasLibres);
    expect(r.vacacionesCount).toBe(anual.vacacionesCount);
    expect(r.domingosCount).toBe(anual.domingosCount);
  });

  test('sin cuenta: domingos y festivos por separado (un festivo en martes no es domingo)', () => {
    const r = contarPeriodo(turnos, {}, '2026-12-07', '2026-12-31');
    expect(r.domingosTrabajados).toBe(0);
    expect(r.festivosTrabajados).toBe(1); // 8 de diciembre, Inmaculada
    expect(r.domingosCount).toBe(1);      // con cuenta van juntos
  });

  test('saldo de horas: lo hecho de más suma y lo que falta resta, solo en días trabajados', () => {
    const dias = [
      { date: '2027-01-04', type: 'work', hours: 9 },
      { date: '2027-01-05', type: 'work', hours: 8 },
      { date: '2027-01-06', type: 'work', hours: 6 },
      { date: '2027-01-07', type: 'sick', hours: 10, turn: 'morning' }, // baja: jornada programada, no cuenta
      { date: '2027-01-08', type: 'rest', hours: 0 },                   // libre: no cuenta
    ];
    const r = contarPeriodo(dias, {}, '2027-01-01', '2027-01-31'); // 8 h por defecto
    expect(r).toMatchObject({ horasDeMas: 1, horasDevueltas: 2, saldoHoras: -1 });
    expect(contarPeriodo(dias, { jornadaDiaria: 7 }, '2027-01-01', '2027-01-31'))
      .toMatchObject({ horasDeMas: 3, horasDevueltas: 1, saldoHoras: 2 });
    expect(contarPeriodo(dias, { jornadaDiaria: 'basura' }, '2027-01-01', '2027-01-31').saldoHoras).toBe(-1);
  });

  test('saldo de horas: jornada de 4h30, un lunes 1h25 de más y otro día se devuelven', () => {
    const lunes = { date: '2027-01-11', type: 'work', hours: 5 + 55 / 60 };
    const devuelta = { date: '2027-01-19', type: 'work', hours: 3 + 5 / 60 };
    const user = { jornadaDiaria: 4.5 };
    const antes = contarPeriodo([lunes], user, '2027-01-01', '2027-01-31');
    expect(Math.round(antes.saldoHoras * 60)).toBe(85); // +1h 25m: se las deben
    const despues = contarPeriodo([lunes, devuelta], user, '2027-01-01', '2027-01-31');
    expect(Math.round(despues.horasDeMas * 60)).toBe(85);
    expect(Math.round(despues.horasDevueltas * 60)).toBe(85);
    expect(despues.saldoHoras).toBe(0); // en paz, sin restos de coma flotante
  });

  test('saldo de horas: una jornada con minutos (4h20)', () => {
    const r = contarPeriodo([{ date: '2027-01-11', type: 'work', hours: 5 }], { jornadaDiaria: 4 + 20 / 60 }, '2027-01-01', '2027-01-31');
    expect(Math.round(r.saldoHoras * 60)).toBe(40);
  });

  test('ignora entradas sin fecha', () => {
    expect(contarPeriodo([{ type: 'work', hours: 8 }], {}, '2026-01-01', '2026-12-31').diasTrabajados).toBe(0);
  });
});
