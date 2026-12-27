import { useCallback, useEffect, useState } from 'react';
import { fetchTodosLosUsuarios } from '../services/firebaseService';

/**
 * useAdminUsuarios — la lista de todos los usuarios para el modo admin, compartida
 * entre Usuarios, Empresas y la ficha. Se pide UNA vez y se guarda en memoria:
 * recorrer todos los usuarios cuesta segundos, y saltar entre pestañas no debe
 * repetirlo. El botón de recargar la vuelve a pedir.
 */
let estado = { usuarios: null, cargando: false, error: null };
const oyentes = new Set();

const publicar = (cambios) => {
  estado = { ...estado, ...cambios };
  oyentes.forEach((fn) => fn(estado));
};

const cargar = async () => {
  if (estado.cargando) return;
  publicar({ cargando: true, error: null });
  try {
    publicar({ usuarios: await fetchTodosLosUsuarios(), cargando: false });
  } catch (e) {
    publicar({ cargando: false, error: e?.message || 'No se pudo cargar la lista de usuarios.' });
  }
};

/** Cambia la copia en memoria sin volver a pedirla (p. ej. tras renombrar una empresa). */
export const actualizarUsuariosEnMemoria = (fn) => {
  if (estado.usuarios) publicar({ usuarios: fn(estado.usuarios) });
};

export function useAdminUsuarios() {
  const [actual, setActual] = useState(estado);

  useEffect(() => {
    oyentes.add(setActual);
    setActual(estado);
    if (!estado.usuarios && !estado.cargando && !estado.error) cargar();
    return () => { oyentes.delete(setActual); };
  }, []);

  const recargar = useCallback(() => cargar(), []);
  return { ...actual, recargar };
}
