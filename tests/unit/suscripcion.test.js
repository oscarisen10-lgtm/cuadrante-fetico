// Test UNITARIO de los planes (utils/suscripcion): a quién se le enseñan, hasta cuándo
// dura el regalo y los textos. Hoy no se cobra nada. npm test
import { describe, test, expect } from 'vitest';
import {
  FIN_PROMO, PLANES, AHORA_NO, planElegido, promoVigente, hayQueOfrecer, textoCuenta,
} from '../../src/utils/suscripcion.js';

const EN_2027 = Date.parse('2027-06-01T10:00:00Z');
const EN_2028 = Date.parse('2028-01-02T10:00:00Z');

describe('el regalo de 2027', () => {
  test('dura hasta el 31 de diciembre a medianoche, hora peninsular', () => {
    expect(FIN_PROMO).toBe(Date.parse('2027-12-31T23:00:00Z'));
    expect(promoVigente(Date.parse('2027-12-31T23:59:59+01:00'))).toBe(true);
    expect(promoVigente(Date.parse('2028-01-01T00:00:00+01:00'))).toBe(false);
  });
});

describe('a quién se le enseñan los planes solos', () => {
  test('a quien tiene cuenta y no los ha visto', () => {
    expect(hayQueOfrecer({ interesVisto: false, ahora: EN_2027 })).toBe(true);
  });

  test('una sola vez, nunca al admin, y no en 2028', () => {
    expect(hayQueOfrecer({ interesVisto: true, ahora: EN_2027 })).toBe(false);
    expect(hayQueOfrecer({ interesVisto: false, esAdmin: true, ahora: EN_2027 })).toBe(false);
    expect(hayQueOfrecer({ interesVisto: false, ahora: EN_2028 })).toBe(false);
  });

  test('sin el perfil de la nube (undefined) se espera: no se sabe si ya los vio', () => {
    expect(hayQueOfrecer({ interesVisto: undefined, ahora: EN_2027 })).toBe(false);
  });
});

describe('planes y textos', () => {
  test('el ahorro que se anuncia es el de verdad', () => {
    const [anual, mensual] = PLANES;
    const pct = Math.round((1 - anual.euros / (mensual.euros * 12)) * 100);
    expect(anual.nota).toBe(`Ahorras un ${pct} %`);
    PLANES.forEach((p) => expect(p.precio).toBe(`${String(p.euros).replace('.', ',')} €`));
  });

  test('"ahora no" y no haber contestado no son un plan', () => {
    expect(planElegido(AHORA_NO)).toBeNull();
    expect(planElegido(null)).toBeNull();
    expect(planElegido('anual').nombre).toBe('Anual');
  });

  test('lo que dice Ajustes', () => {
    expect(textoCuenta({ respuesta: 'anual', ahora: EN_2027 })).toBe('Plan anual de regalo: gratis todo 2027.');
    expect(textoCuenta({ respuesta: 'anual', ahora: EN_2028 })).toBe('Ahora no se cobra nada.');
    expect(textoCuenta({ respuesta: AHORA_NO, ahora: EN_2027 })).toBe('Ahora no se cobra nada.');
    expect(textoCuenta({ respuesta: null, esAdmin: true })).toMatch(/Administrador/);
  });
});
