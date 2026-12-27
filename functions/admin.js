/**
 * ADMINISTRACIÓN — lo que necesita el modo admin de la app (Usuarios y Empresas).
 *
 * Pasa por una callable con Admin SDK para devolver SOLO los campos del panel: los
 * documentos antiguos llevan los turnos dentro y descargarlos enteros desde el móvil
 * serían megas.
 */
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { db, ENFORCE_APP_CHECK } = require("./lib/firebase");
const { isAdminToken, requireAuth } = require("./lib/auth");

const CAMPOS = [
  "profile.fullName", "profile.email", "profile.company", "profile.companyVerified",
  "profile.store", "profile.platform", "profile.lastActiveAt",
];

/**
 * adminListUsers — SOLO admin (custom-claim). Todos los usuarios con cuenta.
 * timeout y memoria por encima de lo normal: recorre la colección entera.
 */
exports.adminListUsers = onCall({
  maxInstances: 5,
  enforceAppCheck: ENFORCE_APP_CHECK,
  timeoutSeconds: 120,
  memory: "512MiB",
}, async (request) => {
  requireAuth(request, HttpsError);
  if (!isAdminToken(request.auth.token)) {
    throw new HttpsError("permission-denied", "Solo el administrador puede ver los usuarios.");
  }

  const snap = await db().collection("users").select(...CAMPOS).get();
  const users = snap.docs.map((d) => {
    const p = d.data().profile || {};
    return {
      uid: d.id,
      fullName: p.fullName || "(sin nombre)",
      email: p.email || "",
      company: typeof p.company === "string" ? p.company : "",
      // Solo un false explícito: lo pone el registro de "fuera de ANGED". Los
      // perfiles antiguos no llevan el campo, y la app decide entonces por el nombre.
      companyVerified: p.companyVerified !== false,
      store: p.store || "Sin tienda",
      platform: p.platform || "",
      // null = app anterior a agosto de 2026, que no sellaba actividad. NO es lo
      // mismo que "lleva mucho sin entrar", y la app lo distingue al pintarlo.
      lastActiveAt: typeof p.lastActiveAt === "number" ? p.lastActiveAt : null,
    };
  }).sort((a, b) => a.fullName.localeCompare(b.fullName, "es"));

  return { users };
});
