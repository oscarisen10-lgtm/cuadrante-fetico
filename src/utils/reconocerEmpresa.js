/**
 * Reconoce, por el nombre que escribe el usuario, las empresas cuyo convenio conoce la
 * app. No se enseña ninguna lista de empresas (decisión de Óscar, 30-dic-2026): cada uno
 * escribe la suya y, si es una de estas, se le aplican sus condiciones.
 *
 * Los `id` son los nombres con los que se guardan desde siempre (COMPANY_RULES, tiendas,
 * functions/lib/validStores): no se cambian, solo se enseñan de otra manera.
 */
const EMPRESAS = [
  { id: 'Supercor', visible: 'Supercor', alias: ['supercor', 'supermercadosupercor', 'supermercadossupercor'] },
  {
    id: 'S. Express', visible: 'Supercor Exprés',
    alias: ['supercorexpres', 'supercorexpress', 'supercorexprex', 'sexpres', 'sexpress'],
  },
  {
    id: 'S. Romero', visible: 'Sánchez Romero',
    alias: ['sanchezromero', 'sromero', 'supermercadosanchezromero', 'supermercadossanchezromero', 'supercorsanchezromero'],
  },
  { id: 'ECI', visible: 'El Corte Inglés', alias: ['elcorteingles', 'corteingles', 'eci', 'grupoelcorteingles'] },
];

// "Súper-Cor  S.A." → "supercorsa": sin tildes, mayúsculas, espacios ni signos.
const compactar = (nombre) =>
  String(nombre || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Nombre guardado de la empresa ("S. Romero") si se reconoce lo escrito, o null. */
export const reconocerEmpresa = (escrito) => {
  const clave = compactar(escrito);
  if (!clave) return null;
  const sinForma = clave.replace(/(sau|slu|sa|sl)$/, '');
  return EMPRESAS.find((e) => e.alias.includes(clave) || e.alias.includes(sinForma))?.id ?? null;
};

/** Cómo se enseña la empresa guardada: "S. Romero" → "Sánchez Romero". */
export const nombreVisibleEmpresa = (company) =>
  EMPRESAS.find((e) => e.id === company)?.visible ?? (company || '');

// Letras que hay que cambiar, quitar, poner o intercambiar para pasar de `a` a `b`.
const distancia = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const coste = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + coste);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
};

/**
 * "¿Querías decir…?": la empresa conocida que se PARECE a lo escrito ("Supercro",
 * "Supercor Majadahonda"), o null. Solo se propone; nunca se aplica un convenio sin que
 * el usuario lo confirme. Con lo que ya se reconoce tal cual no hay nada que proponer.
 */
export const sugerirEmpresa = (escrito) => {
  const clave = compactar(escrito);
  if (clave.length < 5 || reconocerEmpresa(escrito)) return null;
  // De más largo a más corto: "supercorexprespozuelo" contiene también "supercor".
  const candidatos = EMPRESAS
    .flatMap((e) => e.alias.map((alias) => ({ id: e.id, alias })))
    .filter(({ alias }) => alias.length >= 7)
    .sort((a, b) => b.alias.length - a.alias.length);
  const dentro = candidatos.find(({ alias }) => clave.includes(alias));
  if (dentro) return dentro.id;
  return candidatos.find(({ alias }) => distancia(clave, alias) <= (alias.length >= 11 ? 2 : 1))?.id ?? null;
};
