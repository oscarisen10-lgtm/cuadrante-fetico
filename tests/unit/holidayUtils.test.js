// Test UNITARIO de los festivos (getHolidayName / isHoliday). Comprueba los festivos
// comunes de Madrid definidos en config, ambos formatos de fecha (YYYY-MM-DD y MM-DD)
// y que un día normal no es festivo. No necesita red ni Firebase. npm test
import { describe, test, expect } from 'vitest';
import { getHolidayName, isHoliday } from '../../src/utils/holidayUtils.js';
import { STORES, getFestivosLocales } from '../../src/constants/stores.js';

describe('getHolidayName / isHoliday', () => {
  test('reconoce un festivo común (Epifanía, 6 de enero)', () => {
    expect(getHolidayName('2026-01-06')).toBe('Epifanía del Señor');
    expect(isHoliday('2026-01-06')).toBe(true);
  });

  test('acepta el formato corto MM-DD (Navidad)', () => {
    expect(getHolidayName('12-25')).toBe('Natividad del Señor');
    expect(isHoliday('12-25')).toBe(true);
  });

  test('un día laborable normal NO es festivo', () => {
    expect(getHolidayName('2026-03-16')).toBeNull();
    expect(isHoliday('2026-03-16')).toBe(false);
  });

  test('el 1 de enero (Año Nuevo) es festivo', () => {
    expect(isHoliday('2026-01-01')).toBe(true);
  });
});

// Quien trabaja fuera de ANGED solo tiene festivos NACIONALES: no sabemos ni en
// qué comunidad ni en qué municipio está, así que darle el 2 de mayo o San Isidro
// sería regalarle días que no le corresponden.
describe('festivos según la empresa', () => {
  // MIRASIERRA está en Madrid capital → hereda los municipales de Madrid.
  const ANGED = { company: 'Supercor', rank: 'Personal de fresco', store: 'MIRASIERRA' };
  const OTRA = { company: 'Mercadona', companyVerified: false, store: '' };

  test('el de ANGED tiene el 2 de mayo (Comunidad de Madrid)', () => {
    expect(getHolidayName('2026-05-02', ANGED)).toBe('Fiesta de la Comunidad de Madrid');
  });

  test('el de fuera NO tiene el 2 de mayo', () => {
    expect(getHolidayName('2026-05-02', OTRA)).toBeNull();
  });

  test('el de ANGED tiene San Isidro por su tienda de Madrid', () => {
    expect(getHolidayName('2026-05-15', ANGED)).toBe('San Isidro');
  });

  test('el de fuera no tiene festivos municipales', () => {
    expect(getHolidayName('2026-05-15', OTRA)).toBeNull();
    expect(getHolidayName('2026-11-09', OTRA)).toBeNull();
  });

  test('los nacionales sí los tienen los dos', () => {
    ['2026-01-01', '2026-05-01', '2026-10-12', '2026-12-25'].forEach((d) => {
      expect(isHoliday(d, ANGED)).toBe(true);
      expect(isHoliday(d, OTRA)).toBe(true);
    });
  });

  test('escribir a mano el nombre de una tienda real no cuela sus festivos locales', () => {
    const listillo = { company: 'Mercadona', companyVerified: false, store: 'MIRASIERRA' };
    expect(getHolidayName('2026-05-15', listillo)).toBeNull();
  });
});

// Los festivos van POR AÑO. Hasta la 3.14 había una sola lista "MM-DD" (la de 2026)
// que se aplicaba a todos los años: en 2027 habría pintado la Semana Santa de 2026.
describe('festivos por año', () => {
  const ANGED = { company: 'Supercor', rank: 'Personal de fresco', store: 'MIRASIERRA' }; // Madrid capital
  const OTRA = { company: 'Mercadona', companyVerified: false, store: '' };
  // Una tienda de ANGED fuera de Madrid capital (Getafe).
  const GETAFE = { company: 'ECI', rank: 'Personal de cobro', store: 'El Corte Inglés El Bercial' };

  test('2027 en Madrid: decreto 82/2026 (Semana Santa, San José, traslado de agosto)', () => {
    expect(getHolidayName('2027-03-19', ANGED)).toBe('San José');
    expect(getHolidayName('2027-03-25', ANGED)).toBe('Jueves Santo');
    expect(getHolidayName('2027-03-26', ANGED)).toBe('Viernes Santo');
    expect(getHolidayName('2027-08-16', ANGED)).toBe('Traslado de la Asunción de la Virgen');
    expect(getHolidayName('2027-11-01', ANGED)).toBe('Día de Todos los Santos');
  });

  test('2027 ya no arrastra las fechas de 2026', () => {
    ['2027-04-02', '2027-04-03', '2027-11-02', '2027-12-07'].forEach((d) => {
      expect(isHoliday(d, ANGED)).toBe(false);
    });
    // El 2 de mayo de 2027 cae en domingo y no se traslada.
    expect(getHolidayName('2027-05-02', ANGED)).toBeNull();
  });

  test('2027 fuera de ANGED: solo los nueve de toda España (BOE)', () => {
    expect(getHolidayName('2027-03-26', OTRA)).toBe('Viernes Santo');
    expect(isHoliday('2027-03-25', OTRA)).toBe(false); // Jueves Santo: no en todas
    expect(isHoliday('2027-03-19', OTRA)).toBe(false); // San José: autonómico
    expect(isHoliday('2027-08-16', OTRA)).toBe(false); // traslado de Madrid
  });

  test('2027 locales (BOCM 14-dic-2026): Madrid capital y Getafe', () => {
    expect(getHolidayName('2027-05-15', ANGED)).toBe('San Isidro');
    expect(getHolidayName('2027-11-09', ANGED)).toBe('Ntra. Sra. de la Almudena');
    // Getafe: Ascensión y Lunes de Pentecostés, que se mueven con la Pascua (28-mar-2027).
    expect(getHolidayName('2027-05-06', GETAFE)).toBe('Ascensión');
    expect(getHolidayName('2027-05-17', GETAFE)).toBe('Lunes de Pentecostés');
    // Las fechas de 2026 no se arrastran a 2027.
    expect(isHoliday('2027-05-14', GETAFE)).toBe(false);
    expect(isHoliday('2027-05-25', GETAFE)).toBe(false);
    // Y los comunes de Madrid también los tiene.
    expect(getHolidayName('2027-03-19', GETAFE)).toBe('San José');
  });

  test('2027: todo municipio con tienda tiene sus dos festivos locales', () => {
    const ciudades = [...new Set(STORES.map((s) => s.city))];
    ciudades.forEach((ciudad) => {
      expect(Object.keys(getFestivosLocales(ciudad, 2027) || {}), ciudad).toHaveLength(2);
    });
  });

  test('un año sin tabla usa los nacionales calculados (Viernes Santo incluido)', () => {
    // Pascua 2028: 16 de abril → Viernes Santo el 14.
    expect(getHolidayName('2028-04-14', ANGED)).toBe('Viernes Santo');
    expect(getHolidayName('2028-12-25', OTRA)).toBe('Natividad del Señor');
    expect(isHoliday('2028-03-26', ANGED)).toBe(false);
  });
});
