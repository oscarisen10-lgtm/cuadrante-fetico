// Test UNITARIO de las listas de permisos (constants/licenciasData). npm test
//
// El Estatuto de los Trabajadores es el MÍNIMO: el convenio de ANGED puede mejorarlo,
// nunca recortarlo (decisión de Óscar, 15-dic-2026, con el Estatuto actualizado a
// 25-nov-2026). Estas pruebas vigilan que la lista de ANGED no vuelva a enseñar
// menos de lo que da el Estatuto.
import { describe, expect, test } from 'vitest';
import {
  LICENCIAS_CATEGORIES, LICENCIAS_ET_CATEGORIES, LICENCIAS_ET_NOTA, LICENCIAS_ANGED_NOTA,
} from '../../src/constants/licenciasData.js';

const permisos = (categorias) => categorias.flatMap((c) => c.items);
const buscar = (categorias, trozo) => permisos(categorias).find((p) => p.title.includes(trozo));

describe('forma de los permisos', () => {
  test.each([['ANGED', LICENCIAS_CATEGORIES], ['Estatuto', LICENCIAS_ET_CATEGORIES]])('%s: todos tienen título, duración y requisito', (_, categorias) => {
    for (const p of permisos(categorias)) {
      expect(p.title, JSON.stringify(p)).toBeTruthy();
      expect(p.duracion, p.title).toBeTruthy();
      expect(p.requisito, p.title).toBeTruthy();
    }
  });

  test('ningún título se repite dentro de una lista', () => {
    for (const categorias of [LICENCIAS_CATEGORIES, LICENCIAS_ET_CATEGORIES]) {
      const titulos = permisos(categorias).map((p) => p.title);
      expect(new Set(titulos).size).toBe(titulos.length);
    }
  });
});

describe('Estatuto (25-nov-2026)', () => {
  test('duelo: 10 días laborables por pareja, padres o hijos; 3, o 5 con desplazamiento, por el resto', () => {
    const duelo = buscar(LICENCIAS_ET_CATEGORIES, '37.3.b bis');
    expect(duelo.duracion).toContain('10 días laborables');
    expect(duelo.duracion).toContain('3 días laborables');
    expect(duelo.duracion).toContain('ampliables a 5');
  });

  test('están los permisos 37.3.g, h e i', () => {
    for (const art of ['37.3.g', '37.3.h', '37.3.i']) expect(buscar(LICENCIAS_ET_CATEGORIES, art), art).toBeTruthy();
  });

  test('la nota ya no cita la jurisprudencia del Supremo', () => {
    expect(LICENCIAS_ET_NOTA).not.toMatch(/Supremo|jurisprudencia/);
  });
});

describe('ANGED: nunca menos que el Estatuto', () => {
  test('enfermedad grave: 5 días', () => {
    expect(buscar(LICENCIAS_CATEGORIES, 'Enfermedad Grave').duracion).toBe('5 días hábiles.');
  });

  test('fallecimiento: 10 días laborables por pareja, padres o hijos', () => {
    expect(buscar(LICENCIAS_CATEGORIES, 'Fallecimiento de Familiares').duracion).toContain('10 días laborables');
  });

  test('matrimonio incluye el registro de pareja de hecho', () => {
    expect(buscar(LICENCIAS_CATEGORIES, 'Matrimonio o Registro de Pareja de Hecho')).toBeTruthy();
  });

  test('exámenes prenatales: el tiempo indispensable, fuera de la bolsa de 20 horas', () => {
    expect(buscar(LICENCIAS_CATEGORIES, 'Exámenes Prenatales').duracion).toContain('sin tope');
    expect(buscar(LICENCIAS_CATEGORIES, 'Bolsa de 20 horas').requisito).not.toMatch(/prenatal/i);
  });

  test('trae al final los permisos del Estatuto que el convenio no recoge (los mismos objetos)', () => {
    const ultima = LICENCIAS_CATEGORIES[LICENCIAS_CATEGORIES.length - 1];
    expect(ultima.id).toBe('anged-estatuto');
    const titulos = ultima.items.map((p) => p.title);
    for (const art of ['37.3.g', '37.3.h', '37.3.i', '37.9', '37.5']) {
      expect(titulos.some((t) => t.includes(art)), art).toBe(true);
    }
    expect(ultima.items[0]).toBe(buscar(LICENCIAS_ET_CATEGORIES, '37.3.g'));
  });

  test('la nota explica que el Estatuto es el mínimo', () => {
    expect(LICENCIAS_ANGED_NOTA).toContain('nunca recortarlos');
  });
});
