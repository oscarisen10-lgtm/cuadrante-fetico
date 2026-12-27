import { useEffect, useState } from 'react';
import { unirOtrasEmpresas } from '../constants/config';
import { leerEmpresasAnadidas } from '../services/firebaseService';

/**
 * useOtrasEmpresas — la lista del desplegable "Otras empresas": las fijas de la app
 * más las que ha añadido el admin (config/empresas, decisión de Óscar, 15-dic-2026).
 *
 * Se lee UNA vez por sesión y se comparte entre pantallas (Ajustes, registro, modo
 * admin). Mientras llega, o si no se puede leer, se usan las fijas: nadie se queda
 * sin desplegable. Cuando el admin añade o quita una, `refrescarOtrasEmpresas()`
 * vuelve a leerla y avisa a todas las pantallas abiertas.
 */
let anadidas = null;          // null = aún sin leer
let lectura = null;           // promesa en curso, para no leer dos veces a la vez
const oyentes = new Set();

const avisar = () => oyentes.forEach((fn) => fn(unirOtrasEmpresas(anadidas || [])));

export const refrescarOtrasEmpresas = async () => {
  lectura = leerEmpresasAnadidas().then((lista) => {
    anadidas = lista;
    lectura = null;
    avisar();
    return lista;
  });
  return lectura;
};

/** Las empresas añadidas por el admin (sin las fijas), para su pantalla. */
export const empresasAnadidas = () => anadidas || [];

// `leer` = false no toca Firestore: quien usa la app sin cuenta no tiene empresa en
// Ajustes, y su uso no debe costar ni una lectura (la app sin registro es gratis).
export function useOtrasEmpresas(leer = true) {
  const [lista, setLista] = useState(() => unirOtrasEmpresas(anadidas || []));

  useEffect(() => {
    if (!leer) return undefined;
    oyentes.add(setLista);
    // Si ya estaba leída, el estado inicial ya la trae; si no, al llegar avisa.
    if (anadidas === null && !lectura) refrescarOtrasEmpresas();
    return () => { oyentes.delete(setLista); };
  }, [leer]);

  return lista;
}
