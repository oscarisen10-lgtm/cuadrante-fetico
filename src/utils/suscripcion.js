/**
 * Planes de la suscripción (decisión de Óscar, 27-dic-2026), sin nada de React para
 * poder probarlos solos.
 *
 * NO SE COBRA NADA. La pantalla enseña el precio PREVISTO, deja elegir plan y regala
 * todo 2027: así se sabe cuánta gente estaría dispuesta a pagar. Nadie pierde la nube,
 * elija lo que elija. No poner un botón de "pagar" ni un precio como si se cobrara:
 * Apple retira apps por anunciar un precio falso (norma 2.3.1).
 *
 * El cobro real (RevenueCat, webhook, reglas) está guardado en la rama local
 * `guardado/cobro-revenuecat`.
 */

// Fin del regalo: 1-ene-2028 a las 00:00, hora peninsular (en enero es UTC+1). Después
// la app deja de ofrecer los planes; la nube sigue funcionando igual.
export const FIN_PROMO = Date.parse('2028-01-01T00:00:00+01:00');

// Lo que se enseña arriba de los planes, con las palabras de Óscar (30-dic-2026).
// Sin cuenta se usan Resumen, Fichar, Agenda, Permisos del
// Estatuto y Ajustes, todo guardado en el móvil.
export const VENTAJAS_SUSCRIPCION = [
  'Guardado en la nube',
  'Copia de seguridad',
  'Sin anuncios',
];

export const PLANES = [
  { id: 'anual', nombre: 'Anual', euros: 12.99, precio: '12,99 €', por: 'al año', nota: 'Ahorras un 27 %' },
  { id: 'mensual', nombre: 'Mensual', euros: 1.49, precio: '1,49 €', por: 'al mes', nota: null },
];

/** Lo que se guarda en users/{uid}.interes.respuesta. */
export const AHORA_NO = 'no';

export const planElegido = (respuesta) => PLANES.find((p) => p.id === respuesta) || null;

export const promoVigente = (ahora = Date.now()) => ahora < FIN_PROMO;

/**
 * ¿Hay que enseñar los planes sin que los pida? Una sola vez por cuenta. `interesVisto`
 * tiene que ser false de verdad: undefined = el perfil aún no ha llegado de la nube.
 */
export const hayQueOfrecer = ({ interesVisto, esAdmin = false, ahora = Date.now() }) =>
  !esAdmin && interesVisto === false && promoVigente(ahora);

/** La línea de Ajustes > Mi cuenta. */
export const textoCuenta = ({ respuesta, esAdmin = false, ahora = Date.now() }) => {
  if (esAdmin) return 'Administrador: tu elección no cuenta.';
  const plan = planElegido(respuesta);
  if (plan && promoVigente(ahora)) return `Plan ${plan.nombre.toLowerCase()} de regalo: gratis todo 2027.`;
  return 'Ahora no se cobra nada.';
};
