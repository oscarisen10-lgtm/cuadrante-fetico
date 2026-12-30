// Perfil de una cuenta nueva a partir del formulario de alta. Lo comparten el
// registro con correo (AuthView) y el "completa tu alta" de quien entra por
// primera vez con Google o Apple (CompletarAlta): las dos pantallas piden lo mismo
// —empresa, rango, tienda, fecha de alta— y tienen que guardarlo igual.
import { buscarEnLista, limpiarNombreEmpresa } from '../constants/config';
import { reconocerEmpresa, sugerirEmpresa, nombreVisibleEmpresa } from './reconocerEmpresa';

/**
 * @param {FormData|{get:(k:string)=>any}} formData  campos companyName,
 *   companyConfirmada, rank, store, fechaAlta y fullName.
 * @param {{email: string, otrasEmpresas: string[]}} extra
 * @returns {{perfil: object} | {error: string}}
 */
export const perfilDesdeFormulario = (formData, { email, otrasEmpresas = [] }) => {
  // La empresa la escribe el usuario (decisión de Óscar, 30-dic-2026). Si es una de las
  // que tienen convenio en la app, se le aplica; si solo se PARECE, se pregunta antes:
  // ni inventarle un convenio ni dejarle sin él por una errata.
  const escrita = limpiarNombreEmpresa(formData.get('companyName'));
  if (!escrita) return { error: 'Escribe el nombre de tu empresa.' };
  const conocida = reconocerEmpresa(escrita);
  const parecida = formData.get('companyConfirmada') ? null : sugerirEmpresa(escrita);
  if (parecida) {
    return { error: `¿Querías decir ${nombreVisibleEmpresa(parecida)}? Respóndelo debajo del nombre de la empresa.` };
  }
  const otraEmpresa = !conocida;

  // Sin opción vacía, el <select> de rango mostraba la primera ("Jefes") y quien no
  // lo tocaba se daba de alta como jefe, con objetivos de convenio que no son los suyos.
  const rango = otraEmpresa ? '' : formData.get('rank');
  if (!otraEmpresa && !rango) return { error: 'Selecciona tu rango.' };

  const nombre = String(formData.get('fullName') || '').trim() || 'Compañero/a';
  // De aquí sale la parte proporcional de las pagas extra y de los objetivos para
  // quien no lleva el año entero. Vacío = se asume año completo.
  const fechaAlta = formData.get('fechaAlta') || '';

  if (otraEmpresa) {
    // Si ya la conoce el admin ("mercadona"), se guarda con el nombre de la lista; si
    // no, la verá en su pantalla Empresas.
    const company = buscarEnLista(escrita, otrasEmpresas) ?? escrita;
    return {
      perfil: {
        email,
        fullName: nombre,
        company,
        // Marca explícita de "no conocemos su convenio": manda sobre el nombre, que
        // lo escribe el usuario y podría coincidir con una de ANGED (hasKnownConvenio).
        companyVerified: false,
        // Sin centro ni rango: fuera de ANGED no calculan nada.
        store: '',
        rank: '',
        fechaAlta,
      },
    };
  }

  return {
    perfil: {
      email,
      fullName: nombre,
      company: conocida,
      store: formData.get('store') || 'Centro sin definir',
      rank: rango,
      fechaAlta,
    },
  };
};
