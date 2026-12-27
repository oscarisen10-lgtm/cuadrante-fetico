// Test UNITARIO de los datos sin cuenta (services/almacenLocal): que lo guardado en
// el móvil se lea bien aunque esté a medias o roto, y qué días se ofrecen subir a la
// cuenta al entrar. No toca el almacenamiento real. npm test
import { describe, test, expect, vi } from 'vitest';

vi.mock('@capacitor/preferences', () => ({ Preferences: { get: vi.fn(), set: vi.fn(), remove: vi.fn() } }));

const { normalizarInvitado, diasParaSubir } = await import('../../src/services/almacenLocal.js');

describe('normalizarInvitado', () => {
  test('sin nada guardado: datos vacíos con los ajustes por defecto', () => {
    const d = normalizarInvitado(null);
    expect(d.shifts).toEqual([]);
    expect(d.settings.breakDuration).toBe(15);
    expect(d.activeShift).toBeNull();
    expect(d.rechazadoPor).toEqual([]);
  });

  test('descarta los días sin forma de turno en vez de romper el calendario', () => {
    const d = normalizarInvitado({
      shifts: [{ date: '2027-01-04', type: 'work', hours: 7.5 }, null, { type: 'rest' }, 'basura', { date: 5, type: 'rest' }],
    });
    expect(d.shifts).toEqual([{ date: '2027-01-04', type: 'work', hours: 7.5 }]);
  });

  test('mezcla los ajustes guardados con los de por defecto', () => {
    const d = normalizarInvitado({ settings: { breakDuration: 30 } });
    expect(d.settings).toEqual({ notifications: true, breakDuration: 30 });
  });
});

describe('diasParaSubir', () => {
  const movil = normalizarInvitado({
    shifts: [
      { date: '2027-01-04', type: 'work', hours: 7.5 },
      { date: '2027-01-05', type: 'rest', hours: 0 },
    ],
  });

  test('solo los días que la nube no tiene: lo de la nube no se pisa', () => {
    const nube = [{ date: '2027-01-05', type: 'vacation', hours: 0 }];
    expect(diasParaSubir(movil, nube, 'uid1')).toEqual([{ date: '2027-01-04', type: 'work', hours: 7.5 }]);
  });

  test('nada si esa cuenta ya dijo "ahora no", pero sí a otra cuenta', () => {
    const rechazado = { ...movil, rechazadoPor: ['uid1'] };
    expect(diasParaSubir(rechazado, [], 'uid1')).toEqual([]);
    expect(diasParaSubir(rechazado, [], 'uid2')).toHaveLength(2);
  });

  test('nada sin datos del móvil o sin cuenta', () => {
    expect(diasParaSubir(null, [], 'uid1')).toEqual([]);
    expect(diasParaSubir(movil, [], undefined)).toEqual([]);
  });
});
