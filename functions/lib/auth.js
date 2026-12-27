/**
 * Autorización compartida: quién es admin. Punto único de verdad para que no se
 * duplique (ni se desincronice) entre módulos.
 */
const { admin } = require("./firebase");

/**
 * Email del admin: SOLO se usa para PROTEGER su cuenta (que no se pueda borrar desde
 * el panel). La AUTORIZACIÓN de admin va por custom-claim exclusivamente desde el
 * 17-jul-2026 (incidente de borrado).
 *
 * OJO: cambiar este valor NO cambia quién es admin. El claim va por UID y se
 * mueve con scripts/set-admin-claim.js, que además se lo retira al anterior.
 * Los dos tienen que ir a la vez o el admin real y el protegido serán distintos.
 */
const ADMIN_EMAIL = "oscarisen10@gmail.com";

/** Admin SOLO por custom-claim (fallback por email eliminado el 17-jul-2026). */
const isAdminToken = (token) => !!(token && token.admin === true);

/**
 * ¿Es esta la cuenta del administrador, y por tanto intocable?
 *
 * Comprueba DOS cosas: el custom-claim (que es lo que de verdad concede el admin)
 * y el email de ADMIN_EMAIL. Con las dos, la protección no se puede quedar
 * descolgada mientras se cambia de administrador: el claim va por UID y se mueve
 * con un script, y el email se toca aquí, así que entre un paso y el otro habría
 * una ventana en la que el admin de verdad no estaría protegido. Comprobando
 * ambas, durante el cambio quedan protegidos el saliente y el entrante.
 *
 * ⚠️ SEGURIDAD (22-ago-2026): el email se lee SIEMPRE de Firebase Auth, NUNCA del
 * perfil de Firestore, que el propio usuario puede reescribir.
 *
 * @param {string} uid  UID del usuario objetivo.
 */
async function isProtectedAdminAccount(uid) {
  try {
    const user = await admin.auth().getUser(uid);
    if (user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) return true;
    return !!(user.customClaims && user.customClaims.admin === true);
  } catch (e) {
    // Sin cuenta en Auth no hay claim que proteger (p. ej. perfil huérfano).
    if (e && e.code === "auth/user-not-found") return false;
    throw e;
  }
}

/** Lanza si la petición no viene de un usuario autenticado. Devuelve su uid. */
const requireAuth = (request, HttpsError) => {
  if (!request.auth || !request.auth.uid) {
    throw new HttpsError("unauthenticated", "Debes iniciar sesión.");
  }
  return request.auth.uid;
};

module.exports = {
  ADMIN_EMAIL,
  isAdminToken,
  isProtectedAdminAccount,
  requireAuth,
};
