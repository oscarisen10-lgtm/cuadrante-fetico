import { reconocerEmpresa } from '../utils/reconocerEmpresa';

export const CONFIG = {
  MAX_DIAS_HA: 15,
  LIMITE_ANUAL_HORAS: 1770,
  MAX_FINES_CALIDAD: 10,
  UMBRAL_DIA_HA_MINUTOS: 510,
  MAX_DOMINGOS: 22,
  TARGET_DIAS_TRABAJADOS: 268,
  TARGET_DIAS_LIBRES: 76,
  // Los festivos ya no van aquí: ver FESTIVOS_MADRID (por año), más abajo.
};

export const COMPANY_RULES = {
  "Supercor": {
    "Jefes": { horas: 1770, domingos: 22, calidad: 10, trabajados: 235, libres: 99, ha: 0 },
    "Segundos de tiendas": { horas: 1770, domingos: 22, calidad: 10, trabajados: 235, libres: 99, ha: 0 },
    "Gestores": { horas: 1770, domingos: 22, calidad: 10, trabajados: 235, libres: 99, ha: 0 },
    "Coordinadores de frescos": { horas: 1770, domingos: 22, calidad: 10, trabajados: 250, libres: 84, ha: 0 },
    "Personal de fresco": { horas: 1770, domingos: 22, calidad: 10, trabajados: 258, libres: 76, ha: 15 },
    "Personal de cobro": { horas: 1770, domingos: 22, calidad: 10, trabajados: 258, libres: 76, ha: 15 },
    "Personal de implantacion": { horas: 1770, domingos: 22, calidad: 10, trabajados: 258, libres: 76, ha: 15 }
  },
  "S. Romero": {
    "Jefes": { horas: 1770, domingos: 22, calidad: 10, trabajados: 235, libres: 99, ha: 0 },
    "Segundos de tiendas": { horas: 1770, domingos: 22, calidad: 10, trabajados: 235, libres: 99, ha: 0 },
    "Gestores": { horas: 1770, domingos: 22, calidad: 10, trabajados: 235, libres: 99, ha: 0 },
    "Coordinadores de frescos": { horas: 1770, domingos: 22, calidad: 10, trabajados: 250, libres: 84, ha: 0 },
    "Personal de fresco": { horas: 1770, domingos: 22, calidad: 10, trabajados: 258, libres: 76, ha: 15 },
    "Personal de cobro": { horas: 1770, domingos: 22, calidad: 10, trabajados: 258, libres: 76, ha: 15 },
    "Personal de implantacion": { horas: 1770, domingos: 22, calidad: 10, trabajados: 258, libres: 76, ha: 15 }
  },
  "S. Express": {
    "Jefe de tienda": { horas: 1770, domingos: 33, calidad: 12, trabajados: 222, libres: 112, ha: 0 },
    "Coordinador": { horas: 1770, domingos: 33, calidad: 16, trabajados: 222, libres: 112, ha: 0 },
    "Auxiliar de sala": { horas: 1770, domingos: 33, calidad: 16, trabajados: 222, libres: 112, ha: 0 },
    "Personal de cobro": { horas: 1770, domingos: 33, calidad: 16, trabajados: 222, libres: 112, ha: 0 },
    "Personal implantacion": { horas: 1770, domingos: 33, calidad: 16, trabajados: 222, libres: 112, ha: 0 },
    "Personal de frescos": { horas: 1770, domingos: 22, calidad: 10, trabajados: 258, libres: 76, ha: 15 },
    "Personal panaderia": { horas: 1770, domingos: 33, calidad: 16, trabajados: 222, libres: 112, ha: 0 }
  },
  "ECI": {
    "Jefes": { horas: 1770, domingos: 22, calidad: 10, trabajados: 235, libres: 99, ha: 0 },
    "Segundos de tiendas": { horas: 1770, domingos: 22, calidad: 10, trabajados: 235, libres: 99, ha: 0 },
    "Gestores": { horas: 1770, domingos: 22, calidad: 10, trabajados: 235, libres: 99, ha: 0 },
    "Coordinadores de frescos": { horas: 1770, domingos: 22, calidad: 10, trabajados: 250, libres: 84, ha: 0 },
    "Personal de fresco": { horas: 1770, domingos: 22, calidad: 10, trabajados: 258, libres: 76, ha: 15 },
    "Personal de cobro": { horas: 1770, domingos: 22, calidad: 10, trabajados: 258, libres: 76, ha: 15 },
    "Personal de implantacion": { horas: 1770, domingos: 22, calidad: 10, trabajados: 258, libres: 76, ha: 15 }
  }
};

// Puestos cuyo "finde de calidad largo" abarca 4 días (sábado+domingo+lunes+martes)
// en vez de 3 (sábado+domingo+lunes). Reparto teórico del objetivo de 10 findes:
// 2 cortos / 8 largos. El resto de puestos tiene largo de 3 días y reparto 6 cortos / 4 largos.
// Punto único de verdad: usado por el cálculo (useShifts) y por el desglose (DashboardView).
export const RANGOS_FINDE_LARGO_4_DIAS = ["Coordinadores de frescos", "Jefes", "Segundos de tiendas", "Gestores"];
export const tieneFindeLargoDe4Dias = (rank) => RANGOS_FINDE_LARGO_4_DIAS.includes(rank);

// ─── Empresas fuera de ANGED ────────────────────────────────────────────────
// COMPANY_RULES solo cubre las empresas de ANGED, las únicas cuyo convenio
// conocemos. Quien trabaje en otra empresa se registra eligiendo OTHER_COMPANY y
// escribe a mano el nombre de su empresa y su puesto. De esa empresa NO sabemos
// ni su convenio ni sus objetivos, así que no se los inventamos: o los mete él a
// mano en Ajustes (profile.customTargets) o el Resumen va sin objetivos.
export const OTHER_COMPANY = "Otra empresa";

// Cadenas de fuera de ANGED que salen POR SU NOMBRE en el desplegable, en vez de
// obligar a escribirlo a mano en "Otra empresa". Es solo comodidad de registro: a
// efectos de la app reciben EXACTAMENTE el mismo trato que "Otra empresa"
// —companyVerified = false, sin tienda, sin rango, cuenta activa desde el alta—
// porque de su convenio no sabemos nada. La lista NO es una promesa de convenio.
//
// Escribirlas aquí evita además que el mismo sitio acabe guardado de diez formas
// distintas ("mercadona", "MERCADONA", "Mercadona S.A."), que es lo que pasa
// cuando cada uno lo teclea.
//
// Orden alfabético a propósito: son 21 y la gente busca la suya de un vistazo.
export const NON_ANGED_COMPANIES = [
  "Ahorramas",
  "Alcampo",
  "Aldi",
  "Alimerka",
  "BM Supermercados",
  "Caprabo",
  "Condis",
  "Consum",
  "Costco",
  "Covirán",
  "Dia",
  "Eroski",
  "Family Cash",
  "Froiz",
  "Gadis",
  "Herbolarios Navarro",
  "HiperDino",
  "Lidl",
  "Mercadona",
  "Supermercados MAS",
  "Veritas"
];

// ¿Es una de las cadenas de arriba? Sirve para saber si el nombre ya viene del
// desplegable (y no hay que pedirlo por escrito).
export const isNamedOtherCompany = (company) => NON_ANGED_COMPANIES.includes(company);

export const isKnownCompany = (company) =>
  Object.prototype.hasOwnProperty.call(COMPANY_RULES, company);

// ─── Empresas que añade el admin ────────────────────────────────────────────
// Además de las fijas de arriba, el admin puede añadir a la lista las empresas que
// la gente escribe a mano en "Otra empresa" (decisión de Óscar, 15-dic-2026). Viven
// en Firestore (config/empresas, ver leerEmpresasAnadidas) y reciben el MISMO trato
// que las fijas: fuera de ANGED, sin convenio.

// Clave para comparar nombres escritos a mano: "mercadona", "MERCADONA " y
// "Mercadoná" son la misma empresa.
export const claveEmpresa = (nombre) =>
  String(nombre || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .trim().replace(/\s+/g, " ")
    .toLowerCase();

// ¿Es el nombre de una empresa con convenio, escrito como sea ("supercor ")? Esas no
// pueden entrar en "Otras empresas": la app les aplica su convenio.
export const esNombreDeAnged = (nombre) => reconocerEmpresa(nombre) !== null;

// Nombre limpio para guardar: sin espacios de más.
export const limpiarNombreEmpresa = (nombre) => String(nombre || "").trim().replace(/\s+/g, " ");

// Lista del desplegable "Otras empresas": las fijas más las añadidas, sin repetir
// (aunque cambien mayúsculas o tildes) y en orden alfabético. Nunca cuela una de
// ANGED ni "Otra empresa", que van aparte.
export const unirOtrasEmpresas = (anadidas = []) => {
  const porClave = new Map();
  [...NON_ANGED_COMPANIES, ...(Array.isArray(anadidas) ? anadidas : [])].forEach((n) => {
    const limpio = limpiarNombreEmpresa(n);
    const clave = claveEmpresa(limpio);
    if (!clave || porClave.has(clave)) return;
    if (esNombreDeAnged(limpio) || clave === claveEmpresa(OTHER_COMPANY)) return;
    porClave.set(clave, limpio);
  });
  return [...porClave.values()].sort((a, b) => a.localeCompare(b, "es"));
};

// ¿Está esta empresa en la lista? Devuelve el nombre TAL COMO está en la lista
// (el que debe marcar el desplegable), o null si no está.
export const buscarEnLista = (company, lista) => {
  const clave = claveEmpresa(company);
  if (!clave) return null;
  return lista.find((n) => claveEmpresa(n) === clave) ?? null;
};

// ¿Conocemos el convenio de este usuario? El registro de "Otra empresa" marca
// profile.companyVerified = false; se comprueba ANTES que el nombre porque la
// empresa la escribe el propio usuario y podría coincidir con una de ANGED.
// Los perfiles antiguos no llevan el campo y se deciden por el nombre, como siempre.
export const hasKnownConvenio = (user) =>
  user?.companyVerified !== false && isKnownCompany(user?.company);

// ¿Hay que enseñar su EMPRESA en vez de su tienda? (fichas de usuario del panel).
// No es !hasKnownConvenio: un perfil antiguo SIN el campo company es de ANGED (se
// registró cuando solo existía ANGED) y debe seguir enseñando su tienda.
export const esFueraDeAnged = (user) =>
  user?.companyVerified === false || (!!user?.company && !isKnownCompany(user.company));

// Objetivos que puede fijarse a mano un usuario de empresa no verificada.
// A propósito NO están "calidad" ni "ha": son figuras del convenio de ANGED que
// no tienen por qué existir en otra empresa (con 0 sus barras no se pintan).
export const CUSTOM_TARGET_FIELDS = [
  { key: "horas", label: "Horas anuales", max: 4000 },
  { key: "trabajados", label: "Días trabajados", max: 366 },
  { key: "libres", label: "Días libres", max: 366 },
  { key: "domingos", label: "Domingos/festivos", max: 366 }
];

// Sanea los objetivos escritos a mano (vienen de un input, pueden ser basura).
// Devuelve null si el usuario no ha puesto NINGUNO todavía; el Resumen lo usa
// para saber que tiene que pintarse en modo simple (contadores, sin barras).
export const normalizeCustomTargets = (raw) => {
  if (!raw || typeof raw !== "object") return null;
  const out = { horas: 0, trabajados: 0, libres: 0, domingos: 0, calidad: 0, ha: 0, custom: true };
  let alguno = false;
  CUSTOM_TARGET_FIELDS.forEach(({ key, max }) => {
    const n = Number(raw[key]);
    if (Number.isFinite(n) && n > 0) {
      out[key] = Math.min(Math.round(n), max);
      alguno = true;
    }
  });
  return alguno ? out : null;
};

// Punto ÚNICO de verdad de "¿contra qué objetivos comparo a este usuario?".
// Empresa de ANGED → su convenio. Empresa no verificada → solo lo que haya
// puesto a mano, o null. Nunca los de Supercor: para alguien de fuera serían
// una cifra inventada, y un objetivo falso es peor que ningún objetivo.
// Jornada diaria de quien usa la app SIN CUENTA, para sus horas extras: todo lo que
// pase de aquí en un día trabajado (decisión de Óscar, 15-dic-2026). Sin cuenta no
// sabemos su convenio, así que la pone él en Ajustes; mientras no la toque, 8 h, la
// jornada completa más común (40 h semanales en 5 días).
export const JORNADA_DIARIA_POR_DEFECTO = 8;
export const JORNADA_DIARIA_MAXIMA = 12;
export const jornadaDiariaDe = (user) => {
  const j = Number(user?.jornadaDiaria);
  return Number.isFinite(j) && j > 0 && j <= JORNADA_DIARIA_MAXIMA ? j : JORNADA_DIARIA_POR_DEFECTO;
};

//
// El Corte Inglés es la excepción: tiene tienda, festivos y permisos de ANGED, pero su
// cuadrante no lo conocemos, así que los objetivos los pone cada uno en Ajustes
// (decisión de Óscar, 30-dic-2026; antes su Resumen salía "En construcción").
export const tieneObjetivosDeConvenio = (user) =>
  hasKnownConvenio(user) && user.company !== "ECI";

export const resolveTargets = (user) => {
  if (tieneObjetivosDeConvenio(user)) {
    return COMPANY_RULES[user.company][user?.rank] || COMPANY_RULES["Supercor"]["Personal de fresco"];
  }
  return normalizeCustomTargets(user?.customTargets);
};

// ─── Prorrateo por fecha de alta ────────────────────────────────────────────
//
// Los objetivos de arriba son de AÑO NATURAL COMPLETO. A quien entra a mitad de
// año no le corresponden enteros: el convenio de ANGED fija el tope de domingos
// y festivos en proporción al tiempo de contrato dentro del año, y las demás
// figuras anuales (horas, días trabajados, días libres, HA y findes de calidad)
// se reparten con el mismo criterio.
//
// Alguien de alta el 6 de julio de 2026 tiene 179 de los 365 días del año:
//   179/365 × 22 = 10,78 → 11 domingos/festivos, no 22.
//
// Se prorratea por DÍAS NATURALES de contrato, no sobre las aperturas reales de
// la tienda: el calendario de aperturas autorizadas no lo tenemos (cambia por
// centro y por año) y ambos caminos dan la misma cifra — el tope de 22 ya es,
// grosso modo, el 30% de las aperturas de un año completo.
//
// El dato sale de profile.fechaAlta, el MISMO campo de Ajustes que la nómina usa
// para prorratear las pagas extra (ver nominaCalculo.proporcionPagaExtra). Quien
// no lo haya rellenado conserva los objetivos enteros: es lo que le toca a la
// inmensa mayoría (todo el que lleve más de un año) y recortarle el cuadrante por
// un dato que no ha puesto sería peor que no prorratear.

const MS_POR_DIA = 24 * 60 * 60 * 1000;

// 'YYYY-MM-DD' → Date local A MEDIODÍA, para que el cambio de hora no mueva el día
// al restar fechas. No se reutiliza `aFecha` de nomina.js a propósito: ese módulo
// importa este, y el import de vuelta sería circular.
const aFechaLocal = (iso) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  const fecha = new Date(y, m - 1, d, 12, 0, 0, 0);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
};

// Métricas que se recortan. `custom` no es una métrica, es la marca de "objetivos
// escritos a mano"; si se colara aquí, Math.round(true * 0,49) la pondría a 0 o 1
// y el Resumen dejaría de saber de dónde vienen los objetivos.
export const TARGETS_PRORRATEABLES = ["horas", "trabajados", "libres", "domingos", "calidad", "ha"];

/**
 * proporcionAnual — qué fracción del año natural se ha estado de alta.
 *
 * @param {string} fechaAlta  'YYYY-MM-DD' del alta en la empresa (profile.fechaAlta)
 * @param {number} anio       año natural que se está mirando
 * @returns {{proporcion:number, dias:number, diasAnio:number, desde:string, anio:number}|null}
 *          null = año completo (sin fecha, fecha inválida, o alta anterior a ese año),
 *          que es la señal de "no toques los objetivos".
 */
export const proporcionAnual = (fechaAlta, anio) => {
  if (!fechaAlta) return null;
  const alta = aFechaLocal(fechaAlta);
  if (!alta) return null;

  const inicio = new Date(anio, 0, 1, 12);
  const fin = new Date(anio, 11, 31, 12);
  const diasAnio = Math.round((fin - inicio) / MS_POR_DIA) + 1;  // 365, o 366 si es bisiesto

  if (alta <= inicio) return null;                               // ya estaba de alta el 1 de enero
  // Alta posterior a ese año: ese año todavía no estaba en la empresa. Sale 0, no
  // null, para que el Resumen pueda decirlo en vez de enseñar objetivos completos.
  if (alta > fin) return { proporcion: 0, dias: 0, diasAnio, desde: fechaAlta, anio };

  const dias = Math.round((fin - alta) / MS_POR_DIA) + 1;        // el día del alta cuenta
  return { proporcion: dias / diasAnio, dias, diasAnio, desde: fechaAlta, anio };
};

/**
 * prorratearTargets — los objetivos recortados a la parte del año trabajada.
 *
 * Se redondea al entero más cercano, que es la práctica de cuadrante: 10,78 → 11.
 * Devuelve un objeto NUEVO; los de COMPANY_RULES son constantes compartidas por
 * todos los usuarios y mutarlos contaminaría al siguiente que las leyera.
 */
export const prorratearTargets = (targets, proporcion) => {
  if (!targets || !Number.isFinite(proporcion)) return targets;
  const out = { ...targets };
  TARGETS_PRORRATEABLES.forEach((key) => {
    const valor = Number(targets[key]) || 0;
    if (valor > 0) out[key] = Math.round(valor * proporcion);
  });
  return out;
};

// ── Festivos comunes, POR AÑO ────────────────────────────────────────────────
// Hasta la 3.14 había UNA sola lista "MM-DD" sin año (la de 2026) que se aplicaba a
// todos los años: desde el 1 de enero de 2027 habría pintado la Semana Santa y los
// traslados de 2026. Ahora cada año lleva la suya.
//
// PARA AÑADIR UN AÑO (cada octubre): las de Madrid salen del decreto de fiestas
// laborales de la Comunidad de Madrid (BOCM) y las nacionales de la resolución de la
// Dirección General de Trabajo (BOE). Los locales van aparte: MUNICIPAL_HOLIDAYS.
// Un año sin tabla no se queda en blanco: usa festivosNacionalesCalculados().

// Comunidad de Madrid (nacionales + autonómicos). Lo ven todas las empresas de ANGED,
// que están todas en la Comunidad de Madrid.
export const FESTIVOS_MADRID = {
  2026: {
    "01-01": "Año Nuevo",
    "01-06": "Epifanía del Señor",
    "04-02": "Jueves Santo",
    "04-03": "Viernes Santo",
    "05-01": "Fiesta del Trabajo",
    "05-02": "Fiesta de la Comunidad de Madrid",
    "08-15": "Asunción de la Virgen",
    "10-12": "Fiesta Nacional de España",
    "11-02": "Traslado de Todos los Santos",
    "12-07": "Traslado del Día de la Constitución",
    "12-08": "Día de la Inmaculada Concepción",
    "12-25": "Natividad del Señor"
  },
  // Decreto 82/2026, de 30 de septiembre (BOCM núm. 234, 1-oct-2026). El 2 de mayo
  // cae en domingo y ese año no se traslada; la Asunción (domingo) pasa al lunes 16.
  2027: {
    "01-01": "Año Nuevo",
    "01-06": "Epifanía del Señor",
    "03-19": "San José",
    "03-25": "Jueves Santo",
    "03-26": "Viernes Santo",
    "05-01": "Fiesta del Trabajo",
    "08-16": "Traslado de la Asunción de la Virgen",
    "10-12": "Fiesta Nacional de España",
    "11-01": "Día de Todos los Santos",
    "12-06": "Día de la Constitución Española",
    "12-08": "Inmaculada Concepción",
    "12-25": "Natividad del Señor"
  }
};

// Nacionales: festivo en TODAS las comunidades. Es lo que ve quien trabaja fuera de
// ANGED: no sabemos en qué comunidad está, y darle uno autonómico (el 2 de mayo, San
// José…) sería regalarle un festivo que a lo mejor no tiene.
export const FESTIVOS_NACIONALES_POR_ANIO = {
  // 2026: la lista de Madrid sin el 2 de mayo, como lo hacía la app hasta ahora.
  2026: Object.fromEntries(
    Object.entries(FESTIVOS_MADRID[2026]).filter(([mmdd]) => mmdd !== "05-02")
  ),
  // Resolución de 8-oct-2026 de la Dirección General de Trabajo (BOE-A-2026-21254):
  // los nueve que marca para todas las comunidades. El Jueves Santo no está en todas
  // (Cataluña no lo tiene) y el 15 de agosto cae en domingo.
  2027: {
    "01-01": "Año Nuevo",
    "01-06": "Epifanía del Señor",
    "03-26": "Viernes Santo",
    "05-01": "Fiesta del Trabajo",
    "10-12": "Fiesta Nacional de España",
    "11-01": "Todos los Santos",
    "12-06": "Día de la Constitución Española",
    "12-08": "Inmaculada Concepción",
    "12-25": "Natividad del Señor"
  }
};

// Domingo de Pascua (calendario gregoriano, algoritmo de Meeus/Jones/Butcher).
export const domingoDePascua = (anio) => {
  const a = anio % 19, b = Math.floor(anio / 100), c = anio % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return { mes, dia };
};

// Red de seguridad para un año SIN tabla (uno pasado, o uno futuro que aún no se ha
// cargado): los nacionales de fecha fija más el Viernes Santo calculado. Mejor eso que
// pintar las fechas de otro año o no pintar ninguna.
const calculadosCache = new Map();
export const festivosNacionalesCalculados = (anio) => {
  if (calculadosCache.has(anio)) return calculadosCache.get(anio);
  const { mes, dia } = domingoDePascua(anio);
  const viernes = new Date(anio, mes - 1, dia - 2);
  const mmddViernes = `${String(viernes.getMonth() + 1).padStart(2, "0")}-${String(viernes.getDate()).padStart(2, "0")}`;
  const festivos = {
    "01-01": "Año Nuevo",
    "01-06": "Epifanía del Señor",
    [mmddViernes]: "Viernes Santo",
    "05-01": "Fiesta del Trabajo",
    "08-15": "Asunción de la Virgen",
    "10-12": "Fiesta Nacional de España",
    "11-01": "Todos los Santos",
    "12-06": "Día de la Constitución Española",
    "12-08": "Inmaculada Concepción",
    "12-25": "Natividad del Señor"
  };
  calculadosCache.set(anio, festivos);
  return festivos;
};

// Festivos comunes que le tocan a este usuario ESE AÑO. Los de ANGED, los de la
// Comunidad de Madrid; los de fuera, solo los nacionales.
export const getFestivosComunes = (user, anio = new Date().getFullYear()) => {
  const tabla = hasKnownConvenio(user) ? FESTIVOS_MADRID : FESTIVOS_NACIONALES_POR_ANIO;
  return tabla[anio] || festivosNacionalesCalculados(anio);
};

// Web pública de la app (Firebase Hosting) y sus páginas legales.
//
// Apple (guía 5.1.1) y Google Play exigen que la política de privacidad se pueda abrir
// DESDE la app (auditoría 25-oct-2026, H-04). Van siempre con la URL ABSOLUTA: en la app
// nativa, un "/privacidad.html" relativo cargaría la copia que viaja dentro del paquete
// y sacaría al usuario de la app sin botón para volver (en iOS no hay "atrás"). Con la
// URL absoluta, Capacitor la abre en el navegador del sistema.
export const WEB_PUBLICA = 'https://mi-calendario-fe.web.app';
export const URL_PRIVACIDAD = `${WEB_PUBLICA}/privacidad.html`;
export const URL_SOPORTE = `${WEB_PUBLICA}/soporte.html`;
// Condiciones del servicio. Son propias porque la licencia estándar de Apple no vale en Android;
// la página enlaza también a la de Apple para el iPhone.
export const URL_CONDICIONES = `${WEB_PUBLICA}/condiciones.html`;

// 👇 EMAIL DE ADMINISTRADOR 👇
// Ya NO decide quién es admin (ver isAdminUser). Se conserva porque la app lo usa
// para mostrar a quién escribir en los textos de contacto/soporte.
export const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || "";

// Único punto de verdad para "¿este usuario es admin?" (antes repetido en App,
// DashboardView y SettingsView).
//
// ⚠️ Va por CUSTOM CLAIM (auditoría 22-ago-2026). Antes comparaba user.email con
// ADMIN_EMAIL, pero ese `email` NO es el de Firebase Auth: sale de users/{uid}.profile,
// que el propio usuario puede reescribir. Y como VITE_ADMIN_EMAIL viaja en el bundle,
// cualquiera podía copiarlo a su perfil y abrir el panel de administración.
// El claim lo pone solo el backend (scripts/set-admin-claim.js) y llega firmado en el
// token, así que el cliente no puede falsearlo. Sigue siendo solo para la UI: el control
// real está en firestore.rules y en las functions, que ya usaban el claim.
//
// isAdminClaim lo rellena useAuth leyendo getIdTokenResult(). Si el panel de admin
// desaparece, es que la cuenta NO tiene el claim puesto: re-ejecutar
// scripts/set-admin-claim.js y volver a entrar en la app.
export const isAdminUser = (user) => user?.isAdminClaim === true;
