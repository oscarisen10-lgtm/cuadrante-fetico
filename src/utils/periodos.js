// Periodos del Resumen: año, mes o semana alrededor de una fecha de referencia
// (decisión de Óscar, 15-dic-2026: "como en la app nueva"; se trae de allí). Lógica
// pura, sin React, para poder probarla. Las fechas van en hora LOCAL, como la Agenda.
//
// vista: 'anio' | 'mes' | 'semana'
// periodo: { desde: 'AAAA-MM-DD', hasta: 'AAAA-MM-DD' (incluido), titulo }

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const dosCifras = (n) => String(n).padStart(2, '0');
export const aTexto = (d) => `${d.getFullYear()}-${dosCifras(d.getMonth() + 1)}-${dosCifras(d.getDate())}`;

/** Lunes de la semana de `d` (en España la semana empieza en lunes). */
export function lunesDe(d) {
  const lunes = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const desdeLunes = (lunes.getDay() + 6) % 7; // lunes = 0 … domingo = 6
  lunes.setDate(lunes.getDate() - desdeLunes);
  return lunes;
}

export function periodoDe(vista, ref) {
  const anio = ref.getFullYear();
  if (vista === 'anio') {
    return { desde: `${anio}-01-01`, hasta: `${anio}-12-31`, titulo: String(anio) };
  }
  if (vista === 'mes') {
    const mes = ref.getMonth();
    const ultimo = new Date(anio, mes + 1, 0).getDate();
    return {
      desde: `${anio}-${dosCifras(mes + 1)}-01`,
      hasta: `${anio}-${dosCifras(mes + 1)}-${dosCifras(ultimo)}`,
      titulo: `${MESES[mes]} ${anio}`,
    };
  }
  const lunes = lunesDe(ref);
  const domingo = new Date(lunes);
  domingo.setDate(lunes.getDate() + 6);
  const ini = `${lunes.getDate()} ${MESES_CORTOS[lunes.getMonth()]}`;
  const fin = `${domingo.getDate()} ${MESES_CORTOS[domingo.getMonth()]}`;
  // Si la semana cruza de año (28 dic – 3 ene) se dicen los dos años.
  const titulo = lunes.getFullYear() === domingo.getFullYear()
    ? `${ini} – ${fin} ${domingo.getFullYear()}`
    : `${ini} ${lunes.getFullYear()} – ${fin} ${domingo.getFullYear()}`;
  return { desde: aTexto(lunes), hasta: aTexto(domingo), titulo };
}

/** Mueve la referencia `pasos` años, meses o semanas (negativo = hacia atrás). */
export function moverReferencia(vista, ref, pasos) {
  if (vista === 'anio') return new Date(ref.getFullYear() + pasos, 0, 1);
  // Al día 1: si no, del 31 de enero "un mes más" saltaría a marzo.
  if (vista === 'mes') return new Date(ref.getFullYear(), ref.getMonth() + pasos, 1);
  const lunes = lunesDe(ref);
  lunes.setDate(lunes.getDate() + 7 * pasos);
  return lunes;
}

/** ¿Es `ref` del periodo en curso (el que contiene a `hoy`)? */
export function esPeriodoActual(vista, ref, hoy) {
  return periodoDe(vista, ref).desde === periodoDe(vista, hoy).desde;
}

/** Texto de la tarjeta de horas: "HORAS TRABAJADAS EN 2026", "… ESTA SEMANA"… */
export function etiquetaHoras(vista, ref, hoy) {
  const actual = esPeriodoActual(vista, ref, hoy);
  if (vista === 'anio') return `Horas trabajadas en ${ref.getFullYear()}`;
  if (vista === 'mes') return actual ? 'Horas trabajadas este mes' : `Horas trabajadas en ${periodoDe('mes', ref).titulo}`;
  return actual ? 'Horas trabajadas esta semana' : 'Horas trabajadas esa semana';
}

/**
 * Primer mes ('AAAA-MM') que se baja de la nube: los últimos 12 meses rodantes (ver
 * useAuth). Va aquí porque el Resumen lo necesita también: con cuenta no se puede ir
 * a un periodo que empiece antes, porque saldría a cero sin estarlo.
 */
export function mesInicioVentana(hoy) {
  return `${hoy.getFullYear() - 1}-${dosCifras(hoy.getMonth() + 1)}`;
}
