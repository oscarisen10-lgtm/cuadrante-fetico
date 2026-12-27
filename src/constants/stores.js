export const STORES = [
  { name: "LAS MATAS", city: "Las Rozas de Madrid" },
  // "REYES CAT" es Supercor Reyes Católicos, que está en MAJADAHONDA (Avda. Reyes
  // Católicos, 6), no en San Sebastián de los Reyes: el nombre abreviado despistaba.
  // El municipio decide qué festivos locales ve el usuario (ver MUNICIPAL_HOLIDAYS).
  { name: "REYES CAT", city: "Majadahonda" },
  { name: "MAJADAHONDA I", city: "Majadahonda" },
  { name: "MONTE PILAR", city: "Majadahonda" },
  { name: "PARQUE PINAR", city: "Pozuelo de Alarcón" },
  { name: "LA NAVATA", city: "Galapagar" },
  { name: "VILLALBA", city: "Collado Villalba" },
  { name: "GUADARRAMA", city: "Guadarrama" },
  { name: "VILLALBA PUEBLO", city: "Collado Villalba" },
  { name: "CERRO ESPINO", city: "Majadahonda" },
  { name: "MIRASIERRA", city: "Madrid" },
  { name: "PTA HIERRO", city: "Madrid" },
  { name: "PINEA", city: "Majadahonda" },
  { name: "MORALEJA GREEN", city: "Alcobendas" },
  { name: "ZIELO", city: "Pozuelo de Alarcón" },
  { name: "PASEO IMPERIAL", city: "Madrid" },
  { name: "TOLEDO", city: "Madrid" },
  { name: "VALLEHERMOSO", city: "Madrid" },
  { name: "CONDESA DE VENADITO", city: "Madrid" },
  { name: "MARQUES DE MONDEJAR", city: "Madrid" },
  { name: "NUÑEZ DE BALBOA", city: "Madrid" },
  { name: "PONZANO", city: "Madrid" },
  { name: "EMBAJADORES", city: "Madrid" },
  { name: "MARQUEZ DE LOZOYA", city: "Madrid" },
  { name: "NARVAEZ", city: "Madrid" },
  { name: "CLARA DEL REY", city: "Madrid" },
  { name: "DOCTOR FLEMING", city: "Madrid" },
  { name: "AVDA EUROPA", city: "Pozuelo de Alarcón" },
  // Supercor Exprés Pozuelo, en Avda. de la Comunidad de Madrid, 3 (Pozuelo de
  // Alarcón). El Exprés de Las Rozas es otro distinto: "LAS ROZAS" (C/ Chiapas, 2).
  { name: "AVDA COMUNIDAD MADRID", city: "Pozuelo de Alarcón" },
  { name: "JR JIMENEZ", city: "Madrid" },
  { name: "RIVAS", city: "Rivas-Vaciamadrid" },
  { name: "SUANCES ALCALA 494", city: "Madrid" },
  { name: "ARAVACA", city: "Madrid" },
  { name: "LAS ROZAS", city: "Las Rozas de Madrid" },
  { name: "VALDEMARIN", city: "Madrid" },
  { name: "CASTELLO", city: "Madrid" },
  { name: "CASTELLANA", city: "Madrid" },
  { name: "CORAZON DE MARIA", city: "Madrid" },
  { name: "PALACIO DE HIELO", city: "Madrid" },
  { name: "QUINTANA", city: "Madrid" },
  { name: "VALDEBEBAS", city: "Madrid" },
  { name: "PINTO", city: "Pinto" },
  { name: "CEDIAL", city: "Madrid" },
  { name: "VILLANUEVA CAÑADA", city: "Villanueva de la Cañada" },
  { name: "VILLAVICIOSA", city: "Villaviciosa de Odón" },
  { name: "COLMENAR VIEJO", city: "Colmenar Viejo" },
  { name: "3 CANTOS", city: "Tres Cantos" },
  { name: "BARAJAS /CORONALES", city: "Madrid" },
  { name: "SAN SEBASTIAN REYES", city: "San Sebastián de los Reyes" },
  { name: "ALCOBENDAS", city: "Alcobendas" },
  { name: "MONTE CARMELO", city: "Madrid" },
  { name: "MARIA MAEZTU", city: "Madrid" },
  { name: "LAS TABLAS", city: "Madrid" },
  { name: "ARROYOFRESNO / CERRO M", city: "Madrid" },
  { name: "PRADO SOMOSAGUAS", city: "Pozuelo de Alarcón" },
  { name: "MONFORTE LEMOS", city: "Madrid" },
  { name: "ARTURO SORIA", city: "Madrid" },
  { name: "TORRELODONES", city: "Torrelodones" },
  { name: "MERCADO DE SAN ANTON", city: "Madrid" },
  { name: "BARQUILLO", city: "Madrid" },
  { name: "ODONNEL", city: "Madrid" },
  { name: "DIEGO DE LEON", city: "Madrid" },
  { name: "BOADILLA", city: "Boadilla del Monte" },

  // El Corte Inglés (ECI). Centros de Madrid capital y municipios de la Comunidad.
  // Su `city` alimenta los festivos municipales (ver MUNICIPAL_HOLIDAYS).
  { name: "El Corte Inglés Preciados - Callao", city: "Madrid" },
  { name: "El Corte Inglés Castellana", city: "Madrid" },
  { name: "El Corte Inglés Goya", city: "Madrid" },
  { name: "El Corte Inglés Princesa", city: "Madrid" },
  { name: "El Corte Inglés Serrano", city: "Madrid" },
  { name: "El Corte Inglés Sanchinarro", city: "Madrid" },
  { name: "El Corte Inglés Campo de Las Naciones", city: "Madrid" },
  { name: "El Corte Inglés Vista Alegre", city: "Madrid" },
  { name: "El Corte Inglés Pozuelo", city: "Pozuelo de Alarcón" },
  { name: "El Corte Inglés San José de Valderas", city: "Alcorcón" },
  { name: "El Corte Inglés El Bercial", city: "Getafe" },
  { name: "El Corte Inglés Madrid Xanadú", city: "Arroyomolinos" },
  { name: "El Corte Inglés Alcalá de Henares", city: "Alcalá de Henares" }
];

// Centros que pertenecen a El Corte Inglés (ECI). Igual que S_ROMERO_STORES,
// es una lista de nombres para filtrar STORES por empresa en el registro,
// en Ajustes y en el panel de administración.
export const ECI_STORES = [
  "El Corte Inglés Preciados - Callao",
  "El Corte Inglés Castellana",
  "El Corte Inglés Goya",
  "El Corte Inglés Princesa",
  "El Corte Inglés Serrano",
  "El Corte Inglés Sanchinarro",
  "El Corte Inglés Campo de Las Naciones",
  "El Corte Inglés Vista Alegre",
  "El Corte Inglés Pozuelo",
  "El Corte Inglés San José de Valderas",
  "El Corte Inglés El Bercial",
  "El Corte Inglés Madrid Xanadú",
  "El Corte Inglés Alcalá de Henares"
];

// Transforma el nombre de un centro para mostrarlo en pantalla: los centros de
// El Corte Inglés se guardan como "El Corte Inglés X" (así están en Firestore
// para los usuarios ya registrados), pero se muestran como "ECI X". Solo
// afecta a la vista, nunca al dato guardado.
export const formatStoreName = (name) => {
  if (typeof name !== "string") return name;
  if (name === "PINEA") return "PINNEA";
  return name.replace(/^El Corte Inglés\s*/i, "ECI ").trim();
};

export const S_ROMERO_STORES = [
  "ARTURO SORIA",
  "CASTELLANA",
  "CERRO ESPINO",
  "CORAZON DE MARIA",
  "MIRASIERRA",
  "MORALEJA GREEN",
  "PINEA",
  "PTA HIERRO",
  "ZIELO"
];

// Centros de SUPERCOR EXPRÉS. Hasta el 28-ago-2026 no existía esta lista y
// "Supercor" y "S. Express" compartían rama en el filtro del desplegable, así que
// quien elegía Exprés veía TODAS las tiendas (las de Supercor incluidas).
// Contrastada con el listado oficial de establecimientos por bloques.
export const SUPERCOR_EXPRESS_STORES = [
  "3 CANTOS",
  "ALCOBENDAS",
  "ARAVACA",
  "ARROYOFRESNO / CERRO M",
  "AVDA COMUNIDAD MADRID",
  "AVDA EUROPA",
  "BARAJAS /CORONALES",
  "BARQUILLO",
  "CASTELLO",
  "CEDIAL",
  "CLARA DEL REY",
  "COLMENAR VIEJO",
  "CONDESA DE VENADITO",
  "DIEGO DE LEON",
  "DOCTOR FLEMING",
  "EMBAJADORES",
  "JR JIMENEZ",
  "LAS ROZAS",
  "LAS TABLAS",
  "MARIA MAEZTU",
  "MARQUES DE MONDEJAR",
  "MARQUEZ DE LOZOYA",
  "MERCADO DE SAN ANTON",
  "MONFORTE LEMOS",
  "MONTE CARMELO",
  "NARVAEZ",
  "NUÑEZ DE BALBOA",
  "ODONNEL",
  "PONZANO",
  "PRADO SOMOSAGUAS",
  "RIVAS",
  "SAN SEBASTIAN REYES",
  "SUANCES ALCALA 494",
  "TORRELODONES",
  "VALDEMARIN",
  "VALLEHERMOSO",
  "VILLALBA PUEBLO",
  "VILLANUEVA CAÑADA",
  "VILLAVICIOSA"
];

// Tiendas que ve cada empresa en el desplegable (registro y Ajustes). Vive aquí
// y no duplicada en las dos vistas, que es como se coló el fallo de Exprés.
// Supercor se calcula por RESTA: si algún día se añade una tienda a STORES y se
// olvida clasificarla, aparece en Supercor en vez de desaparecer del todo.
export const storesForCompany = (company) => {
  if (company === "S. Romero") return STORES.filter(s => S_ROMERO_STORES.includes(s.name));
  if (company === "ECI") return STORES.filter(s => ECI_STORES.includes(s.name));
  if (company === "S. Express") return STORES.filter(s => SUPERCOR_EXPRESS_STORES.includes(s.name));
  if (company === "Supercor") {
    return STORES.filter(s =>
      !S_ROMERO_STORES.includes(s.name) &&
      !ECI_STORES.includes(s.name) &&
      !SUPERCOR_EXPRESS_STORES.includes(s.name)
    );
  }
  return STORES;
};

// Fiestas laborales de ámbito local, POR AÑO y municipio (fechas MM-DD). Salen de la
// resolución anual de fiestas locales del BOCM, que se publica en diciembre del año
// anterior. OJO: cambian cada año (las de base religiosa se mueven con la Semana
// Santa: Lunes de Pascua, Ascensión, Corpus…), así que NO se copian de un año a otro.
// Un municipio sin entrada para un año no pinta festivos locales ese año: mejor
// ninguno que uno equivocado (el calendario avisa de que faltan).
export const MUNICIPAL_HOLIDAYS = {
  // BOCM núm. 296, de 12-dic-2025 (verificado municipio a municipio el 31-ago-2026).
  2026: {
    "Alcalá de Henares": { "08-06": "Santos Niños", "10-09": "Fiesta local" }, // ECI Alcalá de Henares (fijas)
    "Alcobendas": { "01-24": "Ntra. Sra. de la Paz", "05-15": "San Isidro" },
    "Alcorcón": { "04-06": "Lunes de Pascua", "09-08": "Fiesta local" }, // ECI San José de Valderas
    "Arroyomolinos": { "06-04": "Corpus Christi", "06-05": "Fiesta local" }, // ECI Madrid Xanadú
    "Boadilla del Monte": { "06-01": "San Babilés", "10-05": "Ntra. Sra. del Rosario" },
    "Collado Villalba": { "06-12": "San Antonio de Padua", "07-24": "Santiago Apóstol" },
    "Colmenar Viejo": { "08-31": "Virgen de los Remedios (I)", "09-01": "Virgen de los Remedios (II)" },
    "Galapagar": { "05-15": "San Isidro", "09-14": "Stmo. Cristo de las Mercedes" },
    "Getafe": { "05-14": "Ascensión", "05-25": "Lunes de Pentecostés" }, // ECI El Bercial
    "Guadarrama": { "09-29": "San Miguel", "10-05": "San Francisco de Asís" },
    "Las Rozas de Madrid": { "05-04": "Ntra. Sra. del Retamar", "09-29": "San Miguel Arcángel" },
    "Madrid": { "05-15": "San Isidro", "11-09": "Ntra. Sra. de la Almudena" },
    "Majadahonda": { "09-14": "Stmo. Cristo de los Remedios", "11-25": "Santa Catalina" },
    "Pinto": { "03-19": "San José", "05-15": "San Isidro" },
    "Pozuelo de Alarcón": { "07-16": "Virgen del Carmen", "09-07": "Ntra. Sra. de la Consolación" },
    "Rivas-Vaciamadrid": { "05-14": "Fiestas Locales", "05-15": "San Isidro" },
    "San Sebastián de los Reyes": { "01-20": "San Sebastián", "08-28": "Stmo. Cristo de los Remedios" },
    "Torrelodones": { "07-16": "Virgen del Carmen", "08-14": "Asunción de la Virgen (Local)" },
    "Tres Cantos": { "03-21": "Aniversario de la Ciudad", "06-24": "San Juan" },
    "Villanueva de la Cañada": { "05-15": "San Isidro", "07-24": "San Ignacio de Loyola" },
    "Villaviciosa de Odón": { "01-20": "San Sebastián", "09-21": "Stmo. Cristo del Milagro" }
  },
  // Resolución de 2-dic-2026 de la Dirección General de Trabajo, BOCM núm. 299, de
  // 14-dic-2026 (BOCM-20261214-29), copiada municipio a municipio el 15-dic-2026.
  // El BOCM solo da FECHAS: el nombre se deja el de 2026 si la fecha es la misma, se
  // pone el de la fiesta móvil si cuadra con la Pascua de 2027 (28 de marzo: Lunes de
  // Pascua 29-mar, Ascensión 6-may, Lunes de Pentecostés 17-may, Corpus 27-may) y, si
  // no, "Fiesta local": mejor genérico que un nombre inventado.
  2027: {
    "Alcalá de Henares": { "08-06": "Santos Niños", "10-09": "Fiesta local" },
    "Alcobendas": { "01-25": "Fiesta local", "05-15": "San Isidro" },
    "Alcorcón": { "03-29": "Lunes de Pascua", "09-08": "Fiesta local" },
    "Arroyomolinos": { "05-27": "Corpus Christi", "05-28": "Fiesta local" },
    "Boadilla del Monte": { "05-17": "Fiesta local", "10-04": "Fiesta local" },
    "Collado Villalba": { "06-11": "Fiesta local", "07-23": "Fiesta local" },
    "Colmenar Viejo": { "08-30": "Fiesta local", "08-31": "Fiesta local" },
    "Galapagar": { "09-13": "Fiesta local", "09-14": "Stmo. Cristo de las Mercedes" },
    "Getafe": { "05-06": "Ascensión", "05-17": "Lunes de Pentecostés" },
    "Guadarrama": { "09-29": "San Miguel", "10-04": "San Francisco de Asís" },
    "Las Rozas de Madrid": { "05-03": "Fiesta local", "09-29": "San Miguel Arcángel" },
    "Madrid": { "05-15": "San Isidro", "11-09": "Ntra. Sra. de la Almudena" },
    "Majadahonda": { "09-14": "Stmo. Cristo de los Remedios", "11-25": "Santa Catalina" },
    "Pinto": { "05-15": "San Isidro", "12-20": "Fiesta local" },
    "Pozuelo de Alarcón": { "07-16": "Virgen del Carmen", "09-06": "Fiesta local" },
    "Rivas-Vaciamadrid": { "05-13": "Fiesta local", "05-14": "Fiesta local" },
    "San Sebastián de los Reyes": { "01-20": "San Sebastián", "08-28": "Stmo. Cristo de los Remedios" },
    "Torrelodones": { "07-16": "Virgen del Carmen", "08-13": "Fiesta local" },
    "Tres Cantos": { "03-22": "Fiesta local", "06-24": "San Juan" },
    "Villanueva de la Cañada": { "05-14": "Fiesta local", "07-23": "Fiesta local" },
    "Villaviciosa de Odón": { "01-20": "San Sebastián", "09-20": "Fiesta local" }
  }
};

// Festivos locales de un municipio ese año, o null si no hay (o aún no se han cargado).
export const getFestivosLocales = (city, anio) =>
  (city && MUNICIPAL_HOLIDAYS[anio]?.[city]) || null;

// Municipio del usuario, del que salen sus festivos locales. Se hereda de la
// tienda. Quien trabaja fuera de ANGED no tiene tienda en esta lista, así que se
// queda sin municipio y solo ve los festivos nacionales (ver getFestivosComunes).
export const resolveUserCity = (user) => {
  if (!user?.store) return null;
  return STORES.find(s => s.name === user.store)?.city || null;
};
