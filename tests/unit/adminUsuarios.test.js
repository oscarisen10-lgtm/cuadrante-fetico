import { describe, it, expect } from 'vitest';
import {
  claveEmpresa, limpiarNombreEmpresa, unirOtrasEmpresas, buscarEnLista, esNombreDeAnged,
  NON_ANGED_COMPANIES, OTHER_COMPANY,
} from '../../src/constants/config';
import {
  resumenUsuarios, haceCuanto, coincideBusqueda, agruparPorEmpresa, jornadaDeUsuario, horasYMinutos,
} from '../../src/utils/adminUsuarios';

const DIA = 24 * 60 * 60 * 1000;
const AHORA = new Date(2026, 11, 15, 12).getTime();

describe('Lista de empresas ampliable', () => {
  it('la clave ignora mayúsculas, tildes y espacios', () => {
    expect(claveEmpresa('  Bar   Pacó ')).toBe('bar paco');
    expect(claveEmpresa(null)).toBe('');
    expect(limpiarNombreEmpresa('  Bar   Paco ')).toBe('Bar Paco');
  });

  it('une las fijas con las añadidas, sin repetir y en orden', () => {
    const lista = unirOtrasEmpresas(['Bar Paco', 'mercadona', '  ', 'Bar  paco']);
    expect(lista).toContain('Bar Paco');
    expect(lista.filter((n) => claveEmpresa(n) === 'bar paco')).toHaveLength(1);
    // "mercadona" ya estaba como fija: no se duplica.
    expect(lista.filter((n) => claveEmpresa(n) === 'mercadona')).toHaveLength(1);
    expect(lista).toHaveLength(NON_ANGED_COMPANIES.length + 1);
    expect([...lista].sort((a, b) => a.localeCompare(b, 'es'))).toEqual(lista);
  });

  it('nunca mete una de ANGED ni "Otra empresa" en Otras empresas', () => {
    const lista = unirOtrasEmpresas(['supercor ', 'ECI', OTHER_COMPANY, 'otra empresa']);
    expect(lista).toHaveLength(NON_ANGED_COMPANIES.length);
    expect(esNombreDeAnged('SUPERCOR')).toBe(true);
    expect(esNombreDeAnged('Bar Paco')).toBe(false);
  });

  it('busca en la lista sin distinguir cómo se escribió', () => {
    const lista = unirOtrasEmpresas(['Bar Paco']);
    expect(buscarEnLista('bar paco', lista)).toBe('Bar Paco');
    expect(buscarEnLista('Bar Pepe', lista)).toBeNull();
    expect(buscarEnLista('', lista)).toBeNull();
  });
});

const u = (over) => ({ uid: Math.random().toString(36).slice(2), fullName: 'X', email: '', company: '', companyVerified: true, store: '', platform: '', lastActiveAt: null, ...over });

describe('Resumen de usuarios del admin', () => {
  it('cuenta registrados, activos y plataformas', () => {
    const r = resumenUsuarios([
      u({ company: 'Supercor', platform: 'ios', lastActiveAt: AHORA - 2 * DIA }),
      u({ company: 'Mercadona', companyVerified: false, platform: 'android', lastActiveAt: AHORA - 20 * DIA }),
      u({ company: 'Bar Paco', companyVerified: false, platform: 'android', lastActiveAt: AHORA - 90 * DIA }),
      u({ company: 'ECI', platform: 'web' }),
    ], AHORA);
    expect(r).toMatchObject({
      registrados: 4, deAnged: 2, deOtras: 2,
      activos7: 1, activos30: 2, sinDatosDeUso: 1,
      ios: 1, android: 2, web: 1,
    });
  });

  it('dice hace cuánto entró', () => {
    expect(haceCuanto(null, AHORA)).toBe('Sin datos');
    expect(haceCuanto(AHORA - 1000, AHORA)).toBe('Hoy');
    expect(haceCuanto(AHORA - DIA, AHORA)).toBe('Ayer');
    expect(haceCuanto(AHORA - 5 * DIA, AHORA)).toBe('Hace 5 días');
    expect(haceCuanto(AHORA - 65 * DIA, AHORA)).toBe('Hace 2 meses');
    expect(haceCuanto(AHORA - 400 * DIA, AHORA)).toBe('Hace 1 año');
  });

  it('busca por nombre, email, empresa o tienda sin tildes', () => {
    const x = u({ fullName: 'María López', email: 'maria@x.es', company: 'Supercor', store: 'Alcalá' });
    expect(coincideBusqueda(x, 'maria')).toBe(true);
    expect(coincideBusqueda(x, 'ALCALA')).toBe(true);
    expect(coincideBusqueda(x, 'super')).toBe(true);
    expect(coincideBusqueda(x, 'pepe')).toBe(false);
    expect(coincideBusqueda(x, '  ')).toBe(true);
  });
});

describe('Usuarios por empresa', () => {
  const lista = unirOtrasEmpresas(['Bar Paco']);
  const usuarios = [
    u({ company: 'Supercor' }),
    u({ company: 'Supercor' }),
    u({ company: 'mercadona', companyVerified: false }),
    u({ company: 'Bar Paco', companyVerified: false }),
    u({ company: 'Taller Pepe', companyVerified: false }),
    u({ company: 'taller  pepe', companyVerified: false }),
    u({ company: 'Taller Pepe', companyVerified: false }),
    u({ company: 'supercor', companyVerified: false }),
    u({ company: OTHER_COMPANY, companyVerified: false }),
    u({ company: '', companyVerified: false }),
    u({ company: '' }),
  ];
  const g = agruparPorEmpresa(usuarios, lista);

  it('agrupa las conocidas con el nombre de la lista', () => {
    const porNombre = Object.fromEntries(g.empresas.map((e) => [e.nombre, e]));
    expect(porNombre.Supercor.usuarios).toHaveLength(2);
    expect(porNombre.Supercor.tipo).toBe('convenio');
    expect(porNombre.Mercadona.usuarios).toHaveLength(1);
    expect(porNombre['Bar Paco'].tipo).toBe('lista');
    expect(g.empresas[0].nombre).toBe('Supercor'); // la que más usuarios tiene, primero
  });

  it('junta las nuevas escritas de distinta forma y propone el nombre más repetido', () => {
    const taller = g.nuevas.find((n) => n.clave === 'taller pepe');
    expect(taller.usuarios).toHaveLength(3);
    expect(taller.nombre).toBe('Taller Pepe');
    expect(taller.deAnged).toBe(false);
  });

  it('en empate propone la versión con mayúsculas y sin espacios de más', () => {
    const empate = agruparPorEmpresa([
      u({ company: 'bar  pepa', companyVerified: false }),
      u({ company: 'Bar Pepa', companyVerified: false }),
    ], lista);
    expect(empate.nuevas[0].nombre).toBe('Bar Pepa');
    const soloMinusculas = agruparPorEmpresa([u({ company: 'bar  pepa', companyVerified: false })], lista);
    expect(soloMinusculas.nuevas[0].nombre).toBe('bar pepa');
  });

  it('marca la de ANGED escrita a mano, que no se puede añadir', () => {
    expect(g.nuevas.find((n) => n.clave === 'supercor').deAnged).toBe(true);
  });

  it('separa a quien no escribió empresa y los perfiles antiguos sin ella', () => {
    expect(g.sinNombre).toHaveLength(2);
    expect(g.sinEmpresa).toHaveLength(1);
  });
});

describe('Horas al día de un usuario', () => {
  it('usa la jornada puesta en Ajustes si la hay', () => {
    expect(jornadaDeUsuario({ jornadaDiaria: 4.5 }, { horas: 1770, trabajados: 258 })).toEqual({ minutos: 270, origen: 'puesta' });
  });

  it('si no, la media de sus objetivos', () => {
    const j = jornadaDeUsuario({}, { horas: 1770, trabajados: 258 });
    expect(j).toEqual({ minutos: 412, origen: 'media' });
    expect(horasYMinutos(j.minutos)).toBe('6h 52m');
  });

  it('null si no hay de dónde sacarla', () => {
    expect(jornadaDeUsuario({}, null)).toBeNull();
    expect(jornadaDeUsuario({ jornadaDiaria: 0 }, { horas: 1770 })).toBeNull();
  });
});
