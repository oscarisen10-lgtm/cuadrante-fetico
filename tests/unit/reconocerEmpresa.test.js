import { describe, it, expect } from 'vitest';
import { reconocerEmpresa, sugerirEmpresa, nombreVisibleEmpresa } from '../../src/utils/reconocerEmpresa';
import { COMPANY_RULES, NON_ANGED_COMPANIES, resolveTargets, hasKnownConvenio, tieneObjetivosDeConvenio } from '../../src/constants/config';
import { perfilDesdeFormulario } from '../../src/utils/perfilAlta';

const form = (campos) => ({ get: (k) => campos[k] ?? null });

describe('reconocer la empresa escrita a mano', () => {
  it.each([
    ['Supercor', 'Supercor'], [' SÚPER COR ', 'Supercor'], ['supercor S.A.', 'Supercor'],
    ['Supercor Exprés', 'S. Express'], ['supercor express', 'S. Express'], ['S. Express', 'S. Express'],
    ['Sánchez Romero', 'S. Romero'], ['sanchez romero', 'S. Romero'], ['s romero', 'S. Romero'],
    ['El Corte Inglés', 'ECI'], ['corte ingles', 'ECI'], ['E.C.I.', 'ECI'],
  ])('%s → %s', (escrito, id) => expect(reconocerEmpresa(escrito)).toBe(id));

  it('todas las empresas con convenio se reconocen por su nombre guardado y por el visible', () => {
    Object.keys(COMPANY_RULES).forEach((id) => {
      expect(reconocerEmpresa(id)).toBe(id);
      expect(reconocerEmpresa(nombreVisibleEmpresa(id))).toBe(id);
    });
  });

  it('otras cadenas ni se reconocen ni se confunden', () => {
    [...NON_ANGED_COMPANIES, 'Supersol', 'Bar Romero', 'Hiperdino', ''].forEach((n) => {
      expect(reconocerEmpresa(n)).toBeNull();
      expect(sugerirEmpresa(n)).toBeNull();
    });
  });

  it.each([
    ['Supercro', 'Supercor'], ['Supercor Majadahonda', 'Supercor'], ['Supercor Exprés Pozuelo', 'S. Express'],
    ['Sanches Romero', 'S. Romero'], ['El Corte Inlges', 'ECI'],
  ])('pregunta con «%s» → %s', (escrito, id) => {
    expect(reconocerEmpresa(escrito)).toBeNull();
    expect(sugerirEmpresa(escrito)).toBe(id);
  });
});

describe('alta con la empresa escrita', () => {
  it('con una errata pregunta, y si confirma que es otra la respeta', () => {
    expect(perfilDesdeFormulario(form({ companyName: 'Supercro' }), { email: 'a@b.es' }).error).toMatch(/Supercor/);
    const { perfil } = perfilDesdeFormulario(form({ companyName: 'Supercro', companyConfirmada: '1' }), { email: 'a@b.es' });
    expect(perfil).toMatchObject({ company: 'Supercro', companyVerified: false, store: '', rank: '' });
  });
});

describe('El Corte Inglés pone sus objetivos a mano', () => {
  const eci = { company: 'ECI', rank: 'Jefes', store: 'El Corte Inglés Goya' };
  it('sigue siendo de convenio, pero sin objetivos impuestos', () => {
    expect(hasKnownConvenio(eci)).toBe(true);
    expect(tieneObjetivosDeConvenio(eci)).toBe(false);
    expect(resolveTargets(eci)).toBeNull();
    expect(resolveTargets({ ...eci, customTargets: { horas: 1700 } })).toMatchObject({ horas: 1700, domingos: 0, custom: true });
  });
  it('las demás no cambian', () => {
    expect(resolveTargets({ company: 'Supercor', rank: 'Jefes' }).horas).toBe(1770);
  });
});
