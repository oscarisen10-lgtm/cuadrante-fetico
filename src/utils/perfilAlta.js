// Perfil de una cuenta nueva a partir del formulario de alta. Lo comparten el
// registro con correo (AuthView) y el "completa tu alta" de quien entra por
// primera vez con Google o Apple (CompletarAlta): las dos pantallas piden lo mismo
// —empresa, rango, tienda, fecha de alta— y tienen que guardarlo igual.
import { OTHER_COMPANY, isKnownCompany, buscarEnLista, limpiarNombreEmpresa } from '../constants/config';

/**
 * @param {FormData|{get:(k:string)=>any}} formData  campos company, rank, store,
 *   companyName, fechaAlta y fullName.
 * @param {{email: string, otrasEmpresas: string[]}} extra
 * @returns {{perfil: object} | {error: string}}
 */
export const perfilDesdeFormulario = (formData, { email, otrasEmpresas = [] }) => {
  // Sin `|| "Supercor"`: "" es un estado real (nadie ha elegido). Si se colara,
  // registraría al usuario en una empresa que no es la suya, con su convenio y sus
  // tiendas. El `required` del select ya lo impide; esto es el cinturón.
  const empresa = formData.get('company');
  if (!empresa) return { error: 'Selecciona tu empresa.' };

  // Fuera de ANGED es TODO lo que no está en COMPANY_RULES: tanto "Otra empresa"
  // como las que salen por su nombre (Mercadona, Lidl…). Comprobar solo
  // `=== OTHER_COMPANY` metería a quien eligiera "Mercadona" por la rama de ANGED:
  // con el convenio de Supercor y una tienda por defecto.
  const otraEmpresa = !isKnownCompany(empresa);

  // Sin opción vacía, el <select> de rango mostraba la primera ("Jefes") y quien no
  // lo tocaba se daba de alta como jefe, con objetivos de convenio que no son los suyos.
  const rango = otraEmpresa ? '' : formData.get('rank');
  if (!otraEmpresa && !rango) return { error: 'Selecciona tu rango.' };

  const nombre = String(formData.get('fullName') || '').trim() || 'Compañero/a';
  // De aquí sale la parte proporcional de las pagas extra y de los objetivos para
  // quien no lleva el año entero. Vacío = se asume año completo.
  const fechaAlta = formData.get('fechaAlta') || '';

  if (otraEmpresa) {
    // "Otra empresa" es la única que pide el nombre por escrito. Si lo que escribe
    // ya está en la lista ("mercadona"), se guarda con el nombre de la lista; si no,
    // lo verá el admin en su pantalla Empresas para añadirlo.
    const escrita = formData.get('companyName');
    const company = empresa === OTHER_COMPANY
      ? (buscarEnLista(escrita, otrasEmpresas) ?? (limpiarNombreEmpresa(escrita) || OTHER_COMPANY))
      : empresa;
    return {
      perfil: {
        email,
        fullName: nombre,
        company,
        // Marca explícita de "no conocemos su convenio": manda sobre el nombre, que
        // lo escribe el usuario y podría coincidir con una de ANGED (hasKnownConvenio).
        companyVerified: false,
        // Sin centro ni rango: fuera de ANGED no calculan nada. El centro VACÍO
        // además evita que se le colaran las noticias del delegado de una tienda.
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
      company: empresa,
      store: formData.get('store') || 'Centro sin definir',
      rank: rango,
      fechaAlta,
    },
  };
};
