// Cálculos del modo admin (pantallas Usuarios y Empresas). Puros, sin React ni
// Firebase, para poder probarlos (tests/unit/adminUsuarios.test.js).
//
// Los usuarios llegan de delegadoListUsers("__ALL__"): perfil reducido con uid,
// fullName, email, company, companyVerified (true salvo un false explícito),
// store, platform, lastActiveAt (null = app anterior a agosto de 2026)…
import {
  OTHER_COMPANY, hasKnownConvenio, esNombreDeAnged, claveEmpresa, buscarEnLista, limpiarNombreEmpresa,
} from '../constants/config';

const DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Recuentos de la cabecera de Usuarios. Quien usa la app SIN cuenta no está:
 * sus datos no salen del móvil.
 */
export const resumenUsuarios = (usuarios, ahora = Date.now()) => {
  const r = {
    registrados: 0, deAnged: 0, deOtras: 0,
    activos7: 0, activos30: 0, sinDatosDeUso: 0,
    ios: 0, android: 0, web: 0,
  };
  (usuarios || []).forEach((u) => {
    r.registrados += 1;
    if (hasKnownConvenio(u)) r.deAnged += 1; else r.deOtras += 1;
    if (typeof u.lastActiveAt !== 'number') r.sinDatosDeUso += 1;
    else {
      if (u.lastActiveAt >= ahora - 7 * DIA_MS) r.activos7 += 1;
      if (u.lastActiveAt >= ahora - 30 * DIA_MS) r.activos30 += 1;
    }
    if (u.platform === 'ios') r.ios += 1;
    else if (u.platform === 'android') r.android += 1;
    else if (u.platform === 'web') r.web += 1;
  });
  return r;
};

/** Texto corto de la última vez que abrió la app. */
export const haceCuanto = (ts, ahora = Date.now()) => {
  if (typeof ts !== 'number') return 'Sin datos';
  const dias = Math.floor((ahora - ts) / DIA_MS);
  if (dias <= 0) return 'Hoy';
  if (dias === 1) return 'Ayer';
  if (dias < 30) return `Hace ${dias} días`;
  const meses = Math.floor(dias / 30);
  if (meses < 12) return meses === 1 ? 'Hace 1 mes' : `Hace ${meses} meses`;
  const anios = Math.floor(meses / 12);
  return anios === 1 ? 'Hace 1 año' : `Hace ${anios} años`;
};

/** ¿Encaja el usuario con lo buscado? Nombre, email, empresa o tienda, sin tildes. */
export const coincideBusqueda = (u, texto) => {
  const q = claveEmpresa(texto);
  if (!q) return true;
  return [u.fullName, u.email, u.company, u.store].some((c) => claveEmpresa(c).includes(q));
};

// El nombre más repetido de un grupo ("Bar Paco" ×3 frente a "bar paco" ×1), sin
// espacios de más. En empate, el que lleva más mayúsculas: "Bar Paco" antes que
// "bar paco", que suele ser como se escribe deprisa en el móvil.
const mayusculas = (n) => (n.match(/\p{Lu}/gu) || []).length;
const nombreMasRepetido = (nombres) => {
  const cuenta = new Map();
  nombres.map(limpiarNombreEmpresa).forEach((n) => cuenta.set(n, (cuenta.get(n) || 0) + 1));
  return [...cuenta.entries()]
    .sort((a, b) => b[1] - a[1] || mayusculas(b[0]) - mayusculas(a[0]) || a[0].localeCompare(b[0], 'es'))[0][0];
};

const porNumeroDeUsuarios = (a, b) =>
  b.usuarios.length - a.usuarios.length || a.nombre.localeCompare(b.nombre, 'es');

/**
 * Reparte los usuarios por empresa.
 *  - empresas: las que ya conoce la app (con convenio, o de la lista "Otras
 *    empresas", fijas o añadidas por el admin), con sus usuarios.
 *  - nuevas: nombres escritos a mano que aún no están en la lista. Agrupados sin
 *    distinguir mayúsculas, tildes ni espacios. `deAnged` marca a quien escribió a
 *    mano una de ANGED: esa no se puede añadir a "Otras empresas".
 *  - sinNombre: eligieron "Otra empresa" y no escribieron cuál.
 *  - sinEmpresa: perfiles antiguos sin el campo (se registraron cuando solo
 *    existía ANGED).
 */
export const agruparPorEmpresa = (usuarios, listaOtras = []) => {
  const conocidas = new Map();
  const nuevas = new Map();
  const sinNombre = [];
  const sinEmpresa = [];

  (usuarios || []).forEach((u) => {
    const company = typeof u.company === 'string' ? u.company.trim() : '';
    if (hasKnownConvenio(u)) {
      const g = conocidas.get(company) || { nombre: company, tipo: 'convenio', usuarios: [] };
      g.usuarios.push(u);
      conocidas.set(company, g);
      return;
    }
    if (!company) {
      (u.companyVerified === false ? sinNombre : sinEmpresa).push(u);
      return;
    }
    if (claveEmpresa(company) === claveEmpresa(OTHER_COMPANY)) {
      sinNombre.push(u);
      return;
    }
    const deLaLista = buscarEnLista(company, listaOtras);
    if (deLaLista) {
      const g = conocidas.get(deLaLista) || { nombre: deLaLista, tipo: 'lista', usuarios: [] };
      g.usuarios.push(u);
      conocidas.set(deLaLista, g);
      return;
    }
    const clave = claveEmpresa(company);
    const g = nuevas.get(clave) || { clave, nombres: [], usuarios: [] };
    g.nombres.push(company);
    g.usuarios.push(u);
    nuevas.set(clave, g);
  });

  return {
    empresas: [...conocidas.values()].sort(porNumeroDeUsuarios),
    nuevas: [...nuevas.values()]
      .map(({ clave, nombres, usuarios: us }) => {
        const nombre = nombreMasRepetido(nombres);
        return { clave, nombre, usuarios: us, deAnged: esNombreDeAnged(nombre) };
      })
      .sort(porNumeroDeUsuarios),
    sinNombre,
    sinEmpresa,
  };
};

/**
 * Cuántas horas tiene que hacer al día. Si la ha puesto en Ajustes, esa. Si no, la
 * media que sale de sus objetivos del año (horas ÷ días trabajados): 1770 h entre
 * 258 días son 6 h 52 min. null si no hay de dónde sacarla.
 */
export const jornadaDeUsuario = (profile, targetsAnuales) => {
  const puesta = Number(profile?.jornadaDiaria);
  if (Number.isFinite(puesta) && puesta > 0) {
    return { minutos: Math.round(puesta * 60), origen: 'puesta' };
  }
  const horas = Number(targetsAnuales?.horas) || 0;
  const dias = Number(targetsAnuales?.trabajados) || 0;
  if (horas > 0 && dias > 0) {
    return { minutos: Math.round((horas * 60) / dias), origen: 'media' };
  }
  return null;
};

/** 412 → "6h 52m". */
export const horasYMinutos = (minutos) => `${Math.floor(minutos / 60)}h ${minutos % 60}m`;
