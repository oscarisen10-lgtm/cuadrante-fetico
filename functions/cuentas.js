/**
 * Ciclo de vida de la cuenta: cambio de tienda, activación, borrado y huérfanos.
 *
 * Los DOS caminos de borrado comparten `purgeUserData`, que es idempotente:
 *   deleteMyAccount      — el usuario borra su cuenta desde la app.
 *   cleanupOnAuthDelete   — se elimina la cuenta de Auth desde CUALQUIER sitio
 *                           (app, Admin SDK o la consola de Firebase).
 */
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onDocumentWritten } = require("firebase-functions/v2/firestore");
// v1: los triggers de ciclo de vida de Auth (onDelete) son de 1ª generación. Convive sin
// problema con las funciones v2 del resto del backend.
const functionsV1 = require("firebase-functions/v1");
const { admin, db, ENFORCE_APP_CHECK } = require("./lib/firebase");
const { isAdminToken, isProtectedAdminAccount, requireAuth } = require("./lib/auth");
const { isValidStore, isAngedCompany, storeBelongsToCompany } = require("./lib/validStores");

/**
 * purgeUserData — Borra de Firestore TODO lo asociado a un uid (perfil + subcolecciones,
 * peticiones y lo que quedara de las noticias y los delegados, eliminados el 27-dic-2026).
 * NO toca la cuenta de Auth. Idempotente: si los datos ya no existen, es un no-op (por
 * eso da igual que los dos caminos se solapen).
 */
async function purgeUserData(uid) {
  // 1) Documento de usuario + subcolecciones (shifts, shiftMonths, usage) en una pasada.
  await db().recursiveDelete(db().collection("users").doc(uid));

  // 2) Peticiones del usuario (colección de nivel superior). Se conserva la colección
  //    `requests` solo por las peticiones que dejaran las builds antiguas.
  const reqSnap = await db().collection("requests").where("uid", "==", uid).get();
  for (let i = 0; i < reqSnap.docs.length; i += 400) {
    const batch = db().batch();
    reqSnap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }

  // 3) Restos de las noticias y los delegados: pueden llevar su nombre o datos de otras
  //    personas que solo gestionaba él (RGPD). Quitar cuando esas colecciones no existan.
  const newsSnap = await db().collection("noticiasTienda").where("authorUid", "==", uid).get();
  for (let i = 0; i < newsSnap.docs.length; i += 400) {
    const batch = db().batch();
    newsSnap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  await db().collection("delegados").doc(uid).delete();
  await db().collection("censos").doc(uid).delete();
}

/**
 * deleteMyAccount — Borra la cuenta del usuario que llama, ENTERA y desde el servidor.
 * Antes el borrado era en el cliente y tenía dos problemas:
 *   1) deleteUser() de Auth falla con "requires-recent-login" muy a menudo → quedaba la
 *      cuenta de Auth viva con los datos ya borrados y, al reloguear, se recreaba un
 *      perfil por defecto (borrado fantasma).
 *   2) No limpiaba huérfanos: la subcolección `usage` ni las `requests` (relevante para RGPD).
 * El Admin SDK ignora "requires-recent-login" y borra todo de forma consistente.
 */
// timeout ampliado: purgeUserData hace un recursiveDelete de las subcolecciones del
// usuario (turnos mensuales, turnos diarios legacy, peticiones), y con años de
// historial eso no siempre cabe en los 60 s por defecto.
exports.deleteMyAccount = onCall({
  maxInstances: 5,
  enforceAppCheck: ENFORCE_APP_CHECK,
  timeoutSeconds: 300,
}, async (request) => {
  if (!request.auth || !request.auth.uid) {
    throw new HttpsError("unauthenticated", "Debes iniciar sesión.");
  }
  const uid = request.auth.uid;

  try {
    // 1) Datos de Firestore (helper compartido con cleanupOnAuthDelete).
    await purgeUserData(uid);

    // 2) La cuenta de Auth, al final (el Admin SDK no exige login reciente). Esto dispara
    // además cleanupOnAuthDelete, pero los datos ya no están → repaso idempotente inofensivo.
    await admin.auth().deleteUser(uid);

    return { success: true };
  } catch (error) {
    console.error("Error borrando la cuenta:", error);
    throw new HttpsError("internal", "No se pudo borrar la cuenta por completo. Inténtalo de nuevo.");
  }
});

/**
 * adminDeleteUser — El ADMIN borra la cuenta de OTRO usuario, entera y sin vuelta
 * atrás: perfil, turnos, peticiones y su cuenta de Auth. Solo por custom-claim.
 */
// timeoutSeconds: 300 por lo mismo que deleteMyAccount — el recursiveDelete de un
// usuario con años de historial no siempre cabe en los 60 s por defecto.
exports.adminDeleteUser = onCall({
  maxInstances: 5,
  enforceAppCheck: ENFORCE_APP_CHECK,
  timeoutSeconds: 300,
}, async (request) => {
  requireAuth(request, HttpsError);
  if (!isAdminToken(request.auth.token)) {
    throw new HttpsError("permission-denied", "Solo el administrador puede borrar cuentas.");
  }

  const targetUid = request.data?.uid;
  if (typeof targetUid !== "string" || !targetUid) {
    throw new HttpsError("invalid-argument", "Parámetros no válidos.");
  }

  // El admin no se borra a sí mismo desde el panel: se llevaría por delante el claim
  // y con él la única vía de administrar la app. Para eso está "Eliminar mi cuenta"
  // en Ajustes, donde al menos sabe lo que hace. Se comprueba además contra la cuenta
  // PROTEGIDA porque durante un cambio de administrador el claim y ADMIN_EMAIL pueden
  // estar en cuentas distintas (ver isProtectedAdminAccount).
  if (targetUid === request.auth.uid || await isProtectedAdminAccount(targetUid)) {
    throw new HttpsError("failed-precondition", "No se puede borrar la cuenta del administrador desde el panel.");
  }

  try {
    await purgeUserData(targetUid);
    // La cuenta de Auth, al final. Que no exista NO es un error: un perfil huérfano
    // (Firestore sin Auth) es justo uno de los casos que esto viene a limpiar, y el
    // objetivo —que no quede nada de esa persona— ya está cumplido.
    await admin.auth().deleteUser(targetUid).catch((e) => {
      if (e && e.code === "auth/user-not-found") return;
      throw e;
    });
    console.log(`adminDeleteUser → ${request.auth.uid} borró la cuenta ${targetUid}.`);
    return { success: true, uid: targetUid };
  } catch (error) {
    console.error("Error borrando la cuenta", targetUid, error);
    throw new HttpsError("internal", "No se pudo borrar la cuenta por completo. Inténtalo de nuevo.");
  }
});

/**
 * cambiarMiTienda — ÚNICA vía para que un usuario cambie su tienda y, de paso, su
 * empresa y su rango (en la app, cambiar de empresa arrastra la tienda). Las reglas no
 * dejan tocar `profile.store` desde el cliente: aquí se comprueba contra el catálogo.
 *
 *   Otra empresa → ANGED: companyVerified = true, con la tienda que elija.
 *   ANGED → Otra empresa: companyVerified = false y se vacían tienda y rango en la
 *     misma escritura, porque son del convenio que deja.
 *
 * `pendiente` va siempre a false: lo lee la app 3.14 y anteriores, donde una cuenta
 * podía quedar a la espera de que la activara un delegado.
 */
exports.cambiarMiTienda = onCall({ maxInstances: 10, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  const uid = requireAuth(request, HttpsError);

  // "" es válido: en la app, cambiar de EMPRESA vacía la tienda (las listas de tiendas
  // son distintas por empresa) y obliga a reelegirla.
  //
  // Validado contra el catálogo real (auditoría 22-ago-2026, F-04): el desplegable del
  // cliente no basta, porque la callable se puede llamar directamente.
  const store = String(request.data?.store ?? "").trim();
  if (store.length > 80 || !isValidStore(store)) {
    throw new HttpsError("invalid-argument", "Tienda no válida.");
  }

  const ref = db().collection("users").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new HttpsError("not-found", "Tu perfil todavía no existe.");
  }
  const profile = snap.data().profile || {};

  // ¿Se pide cambiar de empresa, o solo de tienda? Se distingue "no viene empresa"
  // de "viene una", porque no son lo mismo: un perfil antiguo puede no tener
  // `company` guardada, y tratar esa ausencia como "está fuera de ANGED" le
  // vaciaría la tienda sin que nadie lo hubiera pedido.
  const companyRaw = request.data?.company;
  const companyPedida = typeof companyRaw === "string" && companyRaw.trim()
    ? companyRaw.trim()
    : null;
  if (companyPedida && companyPedida.length > 80) {
    throw new HttpsError("invalid-argument", "Empresa no válida.");
  }

  const eraNoVerificada = profile.companyVerified === false;
  const company = companyPedida ?? String(profile.company || "");

  // `saleDeAnged` mira el DESTINO. Sin empresa pedida se conserva el estado actual:
  // esta llamada es entonces un simple cambio de tienda.
  const saleDeAnged = companyPedida ? !isAngedCompany(companyPedida) : eraNoVerificada;

  // Fuera de ANGED nadie tiene tienda (las reglas lo exigen también).
  const storeFinal = saleDeAnged ? "" : store;

  // La pertenencia SOLO se comprueba contra la empresa que llega en ESTA llamada,
  // nunca contra la que ya tuviera guardada.
  //
  // ⚠️ No es un matiz: hasta el 28-ago-2026 el desplegable ofrecía TODAS las tiendas
  // a quien elegía "Supercor" (ese era el fallo de Exprés), así que hay usuarios ya
  // registrados como Supercor trabajando en centros que ahora clasificamos como
  // Exprés. Validar contra su empresa guardada les dejaría sin poder cambiarse de
  // tienda nunca más — les romperíamos la app por corregir un dato nuestro.
  if (!saleDeAnged && companyPedida && !storeBelongsToCompany(storeFinal, companyPedida)) {
    throw new HttpsError("invalid-argument", "Esa tienda no es de esa empresa.");
  }

  // Sin cambio real no se escribe. Se normaliza porque un perfil antiguo puede no tener
  // los campos, y `undefined === ""` sería un falso cambio.
  const mismaEmpresa = String(profile.company || "") === company &&
                       eraNoVerificada === saleDeAnged;
  if (String(profile.store || "") === storeFinal && mismaEmpresa) {
    return { success: true, store: storeFinal, pendiente: false };
  }

  const update = { profile: { store: storeFinal } };

  // La empresa solo se toca si se ha pedido cambiarla. Escribir `company` y
  // `companyVerified` en un simple cambio de tienda le pondría empresa a perfiles
  // antiguos que no la tenían, y eso decide su convenio.
  if (companyPedida) {
    update.profile.company = companyPedida;
    update.profile.companyVerified = !saleDeAnged;
  }

  // El rango es del convenio: fuera de ANGED no significa nada y se vacía.
  //
  // Un rango VACÍO que llega explícitamente ("") ahora BORRA el guardado, en vez de
  // ignorarse. Lo necesita el cambio de empresa dentro de ANGED: los rangos de cada
  // convenio son distintos (los de S. Express no son los de Supercor), así que al
  // cambiar hay que dejarlo en blanco para que el usuario elija el suyo. Antes se
  // conservaba el viejo —que podía no existir en la empresa nueva, y entonces los
  // objetivos caían a un cálculo por defecto sin avisar.
  // Ojo a la distinción: `undefined` (la clave ni viene) sigue significando "no toques
  // el rango", que es lo que hace el cambio de SOLO tienda.
  const rank = request.data?.rank;
  if (saleDeAnged) {
    update.profile.rank = "";
  } else if (typeof rank === "string" && rank.length <= 80) {
    update.profile.rank = rank.trim();
  }

  await ref.set(update, { merge: true });

  return { success: true, store: storeFinal, pendiente: false };
});

/**
 * activarCuenta — Deja ACTIVA cualquier cuenta que siga marcada como pendiente.
 *
 * La app 3.14 y anteriores crean las cuentas con membership.active == false y no dejan
 * marcar libres ni abrir permisos hasta que alguien las activa. Eso lo hacían los
 * delegados, que ya no existen. Como la app escribe en el perfil al abrirse, las
 * pendientes antiguas también se arreglan solas la próxima vez que esa persona entre.
 * La app actual no mira este campo. Quitar cuando nadie use la 3.14.
 */
exports.activarCuenta = onDocumentWritten({ document: "users/{uid}", maxInstances: 5 }, async (event) => {
  const despues = event.data && event.data.after;
  if (!despues || !despues.exists) return;
  const { membership } = despues.data();
  if (!membership || membership.active === true) return;
  // update() y no set(): si la cuenta se borra justo entonces, no hay que recrearla.
  await despues.ref.update({ "membership.active": true })
    .catch((e) => console.warn("activarCuenta:", e.message));
});

/**
 * cleanupOnAuthDelete — Trigger de Auth (1ª gen): salta cuando se ELIMINA cualquier cuenta de
 * Authentication, venga de donde venga (app, Admin SDK o la consola de Firebase). Limpia los
 * datos de Firestore para que NUNCA quede un perfil huérfano — que si no, seguiría apareciendo
 * en la lista del admin, porque esa se lee de la colección `users` (no de Auth).
 * Región europe-west1 como el resto del backend. Nunca lanza: registra el error y sigue.
 */
exports.cleanupOnAuthDelete = functionsV1
  .region("europe-west1")
  .auth.user()
  .onDelete(async (user) => {
    try {
      await purgeUserData(user.uid);
      console.log(`cleanupOnAuthDelete → datos de ${user.uid} eliminados de Firestore.`);
    } catch (e) {
      console.error("cleanupOnAuthDelete error:", e);
    }
  });
