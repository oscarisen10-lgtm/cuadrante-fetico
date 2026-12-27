/**
 * Tests de la LÓGICA DE NEGOCIO de las Cloud Functions.
 *
 * Por qué existen (auditoría 22-ago-2026, F-17): `functionsExports.test.js` solo
 * comprueba que los nombres sigan exportados, no lo que HACEN.
 *
 * Cómo funcionan: las funciones v2 exponen `.run(request)`, así que se invocan
 * directamente contra los emuladores de Firestore y Auth — sin desplegar nada y sin
 * `firebase-functions-test`.
 *
 * Se ejecuta con:  npm run test:functions   (necesita Java 21, como los de reglas)
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { beforeAll, beforeEach, afterAll, describe, test, expect } from 'vitest';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// El Admin SDK decide a qué apunta al INICIALIZARSE, así que estas variables tienen
// que estar puestas antes de cargar functions/index.js (que llama a initializeApp).
process.env.GCLOUD_PROJECT = 'demo-cuadrante';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';

const require_ = createRequire(import.meta.url);
const fns = require_(join(ROOT, 'functions', 'index.js'));
const admin = require_(join(ROOT, 'functions', 'node_modules', 'firebase-admin'));

const db = admin.firestore();
const auth = admin.auth();

// --- Personajes ---
const ADMIN_UID = 'admin1';
const USER_CENTRO = 'userCentro';
const USER_BARNA = 'userBarna';
const FUERA_UID = 'userFuera';      // empresa no verificada

// Tiendas REALES del catálogo (lib/validStores.js las valida).
const TIENDA_A = 'PINEA';
const TIENDA_B = 'MIRASIERRA';

/** request de una callable: quien llama + los datos. */
const req = (uid, data = {}, claims = {}) => ({
  auth: { uid, token: { ...claims } },
  data,
});

/** Borra una colección entera del emulador (no hay clearFirestore aquí). */
const limpiar = async (col) => {
  const snap = await db.collection(col).get();
  await Promise.all(snap.docs.map((d) => d.ref.delete()));
};

beforeAll(async () => {
  // Cuenta de Auth del admin: isProtectedAdminAccount la busca por email para
  // impedir que se borre desde el panel.
  await auth.createUser({ uid: ADMIN_UID, email: 'oscarisen10@gmail.com' }).catch(() => {});
});

beforeEach(async () => {
  await Promise.all([limpiar('users'), limpiar('delegados'), limpiar('noticiasTienda'), limpiar('censos')]);

  await db.collection('users').doc(USER_CENTRO).set({
    profile: { fullName: 'Usuario Centro', store: TIENDA_A },
    membership: { active: false, createdAt: 1 },
  });
  await db.collection('users').doc(USER_BARNA).set({
    profile: { fullName: 'Usuario Barna', store: TIENDA_B },
    membership: { active: false, createdAt: 1 },
  });
  await db.collection('users').doc(FUERA_UID).set({
    profile: { fullName: 'De Fuera', store: '', companyVerified: false },
    membership: { active: true, createdAt: 1 },
  });
  await db.collection('users').doc(ADMIN_UID).set({
    profile: { fullName: 'Admin', store: TIENDA_B },
  });
});

afterAll(async () => {
  await admin.app().delete().catch(() => {});
});

const perfil = async (uid) => (await db.collection('users').doc(uid).get()).data();

// ───────────────────────────────────────────────────────────────────────────────
describe('cambiarMiTienda', () => {
  test('cambia la tienda y NO deja la cuenta pendiente (ya no hay quien la active)', async () => {
    await db.collection('users').doc(USER_CENTRO).set({ membership: { active: true } }, { merge: true });

    const res = await fns.cambiarMiTienda.run(req(USER_CENTRO, { store: TIENDA_B }));

    expect(res).toEqual({ success: true, store: TIENDA_B, pendiente: false });
    const d = await perfil(USER_CENTRO);
    expect(d.profile.store).toBe(TIENDA_B);
    expect(d.membership.active).toBe(true);
  });

  test('sin sesión, no', async () => {
    await expect(fns.cambiarMiTienda.run({ data: { store: TIENDA_B } })).rejects.toThrow(/iniciar sesión/i);
  });

  test('una cuenta de fuera de ANGED no se lleva tienda si no declara empresa', async () => {
    const res = await fns.cambiarMiTienda.run(req(FUERA_UID, { store: TIENDA_A }));

    expect(res.store).toBe('');
    const d = await perfil(FUERA_UID);
    expect(d.profile.store).toBe('');
    expect(d.profile.companyVerified).toBe(false);
  });

  // El camino de vuelta (28-ago-2026). Antes quien se registraba en "Otra empresa" se
  // quedaba encerrado ahí para siempre.
  test('de fuera de ANGED a una empresa de ANGED: entra y sigue activa', async () => {
    const res = await fns.cambiarMiTienda.run(
      req(FUERA_UID, { company: 'S. Romero', store: TIENDA_A, rank: 'Jefes' })
    );

    expect(res.pendiente).toBe(false);
    const d = await perfil(FUERA_UID);
    expect(d.profile).toMatchObject({ store: TIENDA_A, company: 'S. Romero', companyVerified: true, rank: 'Jefes' });
    expect(d.membership.active).toBe(true);
  });

  test('de ANGED a "Otra empresa": vacía tienda y rango', async () => {
    await db.collection('users').doc(USER_CENTRO).set({
      profile: { fullName: 'Usuario Centro', store: TIENDA_A, company: 'Supercor', rank: 'Jefes' },
      membership: { active: true },
    });

    const res = await fns.cambiarMiTienda.run(
      req(USER_CENTRO, { company: 'Otra empresa', store: '' })
    );

    expect(res.pendiente).toBe(false);
    const d = await perfil(USER_CENTRO);
    expect(d.profile.store).toBe('');
    expect(d.profile.rank).toBe('');
    expect(d.profile.companyVerified).toBe(false);
    expect(d.membership.active).toBe(true);
  });

  // Cambiar de empresa DENTRO de ANGED tiene que poder vaciar el rango: los rangos de
  // cada convenio son distintos, y Ajustes lo manda vacío para que el usuario elija el
  // suyo. Antes un "" se ignoraba y se conservaba el rango viejo (que podía no existir
  // en la empresa nueva), o peor: Ajustes mandaba el PRIMERO del convenio, que es
  // "Jefes", y te guardaba como jefe sin enterarte.
  test('cambiar de empresa dentro de ANGED con rango vacío BORRA el rango anterior', async () => {
    await db.collection('users').doc(USER_CENTRO).set({
      profile: { fullName: 'Usuario Centro', store: TIENDA_A, company: 'Supercor', rank: 'Jefes' },
      membership: { active: true },
    });

    await fns.cambiarMiTienda.run(
      req(USER_CENTRO, { company: 'ECI', store: '', rank: '' })
    );

    const d = await perfil(USER_CENTRO);
    expect(d.profile.rank).toBe('');
    expect(d.profile.company).toBe('ECI');
  });

  // La otra mitad de lo mismo: si la clave `rank` NI SIQUIERA VIENE, no se toca. Es el
  // cambio de SOLO tienda (el desplegable de centro de Ajustes), que no debe hacer que
  // nadie pierda su rango por el camino.
  test('cambiar solo de tienda, sin mandar rango, NO toca el rango guardado', async () => {
    await db.collection('users').doc(USER_CENTRO).set({
      profile: { fullName: 'Usuario Centro', store: TIENDA_A, company: 'Supercor', rank: 'Personal de cobro' },
      membership: { active: true },
    });

    await fns.cambiarMiTienda.run(req(USER_CENTRO, { store: TIENDA_B }));

    expect((await perfil(USER_CENTRO)).profile.rank).toBe('Personal de cobro');
  });

  // Con Supercor y Exprés separados (28-ago-2026), una llamada directa podía declarar
  // una empresa y una tienda que no se corresponden. El desplegable nunca ofrecería esa combinación.
  test('rechaza una tienda que no es de la empresa declarada', async () => {
    await expect(
      // PINEA es de S. Romero, no de ECI.
      fns.cambiarMiTienda.run(req(USER_CENTRO, { company: 'ECI', store: TIENDA_A }))
    ).rejects.toThrow(/invalid-argument|no es de esa empresa/i);
  });

  // Hasta el 28-ago-2026 el desplegable ofrecía TODAS las tiendas a quien elegía
  // "Supercor", así que hay usuarios registrados como Supercor en centros que ahora
  // son Exprés. Validar contra su empresa GUARDADA les dejaría sin poder cambiarse
  // de tienda nunca más: la comprobación solo mira la empresa de la propia llamada.
  test('no bloquea a quien ya tiene una empresa y una tienda que no casan', async () => {
    await db.collection('users').doc(USER_CENTRO).set({
      // BARQUILLO es de Exprés; su perfil dice Supercor. Combinación heredada real.
      profile: { fullName: 'Usuario Centro', store: 'BARQUILLO', company: 'Supercor' },
      membership: { active: true },
    });

    const res = await fns.cambiarMiTienda.run(req(USER_CENTRO, { store: 'ODONNEL' }));

    expect(res.success).toBe(true);
    expect((await perfil(USER_CENTRO)).profile.store).toBe('ODONNEL');
  });

  // F-04: antes solo se validaba la longitud y el desplegable del cliente era la
  // única barrera.
  test('rechaza una tienda que no existe en el catálogo', async () => {
    await expect(
      fns.cambiarMiTienda.run(req(USER_CENTRO, { store: 'TIENDA-INVENTADA' }))
    ).rejects.toThrow(/invalid-argument|no válida/i);
  });

  test('acepta "" (cambiar de empresa vacía la tienda)', async () => {
    const res = await fns.cambiarMiTienda.run(req(USER_CENTRO, { store: '' }));
    expect(res.success).toBe(true);
  });

});

// ───────────────────────────────────────────────────────────────────────────────
// La app 3.14 crea las cuentas "pendientes" y las bloquea hasta que alguien las activa.
// Sin delegados, eso lo hace este trigger al escribirse el documento.
describe('activarCuenta', () => {
  const escribir = async (uid) => fns.activarCuenta.run({
    params: { uid }, data: { after: await db.collection('users').doc(uid).get() },
  });

  test('una cuenta pendiente queda activa, sin perder su fecha de alta', async () => {
    await escribir(USER_CENTRO);
    expect((await perfil(USER_CENTRO)).membership).toEqual({ active: true, createdAt: 1 });
  });

  test('a una cuenta activa, o sin el campo, no la toca (no se llama a sí misma sin fin)', async () => {
    for (const uid of [FUERA_UID, ADMIN_UID]) {
      const antes = await db.collection('users').doc(uid).get();
      await escribir(uid);
      const despues = await db.collection('users').doc(uid).get();
      expect(despues.updateTime.isEqual(antes.updateTime)).toBe(true);
    }
  });

  test('si la cuenta se acaba de borrar, no la recrea', async () => {
    const after = await db.collection('users').doc(USER_CENTRO).get();
    await db.collection('users').doc(USER_CENTRO).delete();
    await fns.activarCuenta.run({ params: { uid: USER_CENTRO }, data: { after } });
    await escribir(USER_CENTRO);
    expect((await db.collection('users').doc(USER_CENTRO).get()).exists).toBe(false);
  });
});

// ───────────────────────────────────────────────────────────────────────────────
// Borrar la cuenta de otro es de las pocas cosas sin vuelta atrás: importa QUIÉN puede.
describe('adminDeleteUser', () => {
  const comoAdmin = (data) => req(ADMIN_UID, data, { admin: true });

  test('el admin borra el perfil y sus subcolecciones', async () => {
    await db.collection('users').doc(USER_CENTRO).collection('shiftMonths').doc('2026-09')
      .set({ dias: { '2026-09-01': { hours: 8 } } });

    await fns.adminDeleteUser.run(comoAdmin({ uid: USER_CENTRO }));

    expect((await db.collection('users').doc(USER_CENTRO).get()).exists).toBe(false);
    expect((await db.collection('users').doc(USER_CENTRO).collection('shiftMonths').get()).empty).toBe(true);
  });

  // Auditoría 25-oct-2026 (H-03): el censo son datos de OTRAS personas que solo
  // gestionaba ese delegado; sin él, se quedaban en Firestore sin dueño.
  test('borra también lo que quedara de cuando era delegado', async () => {
    await db.collection('censos').doc(USER_CENTRO).set({
      prospects: { [TIENDA_A]: [{ name: 'Futura', section: 'Sala' }] }, updatedAt: 1,
    });
    await db.collection('delegados').doc(USER_CENTRO).set({ stores: [TIENDA_A] });
    await db.collection('noticiasTienda').doc('n1').set({ authorUid: USER_CENTRO, title: 'Vieja' });

    await fns.adminDeleteUser.run(comoAdmin({ uid: USER_CENTRO }));

    expect((await db.collection('censos').doc(USER_CENTRO).get()).exists).toBe(false);
    expect((await db.collection('delegados').doc(USER_CENTRO).get()).exists).toBe(false);
    expect((await db.collection('noticiasTienda').get()).empty).toBe(true);
  });

  test('borra también su cuenta de Auth, para que pueda registrarse de nuevo', async () => {
    await auth.createUser({ uid: USER_CENTRO, email: 'centro@test.com' }).catch(() => {});

    await fns.adminDeleteUser.run(comoAdmin({ uid: USER_CENTRO }));

    await expect(auth.getUser(USER_CENTRO)).rejects.toMatchObject({ code: 'auth/user-not-found' });
  });

  // Un perfil de Firestore sin cuenta de Auth es justo uno de los restos que esto
  // viene a limpiar: que no exista en Auth no puede hacer fallar el borrado.
  test('un perfil huérfano (sin cuenta de Auth) se borra sin error', async () => {
    await expect(
      fns.adminDeleteUser.run(comoAdmin({ uid: USER_CENTRO }))
    ).resolves.toMatchObject({ success: true });
    expect((await db.collection('users').doc(USER_CENTRO).get()).exists).toBe(false);
  });

  test('un usuario normal no puede borrar a nadie', async () => {
    await expect(
      fns.adminDeleteUser.run(req(USER_BARNA, { uid: USER_CENTRO }))
    ).rejects.toThrow(/Solo el administrador/i);
    expect((await db.collection('users').doc(USER_CENTRO).get()).exists).toBe(true);
  });

  // Borrarse a sí mismo se llevaría por delante el custom-claim, que es la ÚNICA
  // vía de administrar la app: no habría forma de recuperarlo desde dentro.
  test('el admin no puede borrarse a sí mismo desde el panel', async () => {
    await expect(
      fns.adminDeleteUser.run(comoAdmin({ uid: ADMIN_UID }))
    ).rejects.toThrow(/administrador/i);
    expect((await db.collection('users').doc(ADMIN_UID).get()).exists).toBe(true);
  });

  test('rechaza un uid que no es una cadena', async () => {
    await expect(
      fns.adminDeleteUser.run(comoAdmin({ uid: 123 }))
    ).rejects.toThrow(/invalid-argument|no válidos/i);
  });
});


// ───────────────────────────────────────────────────────────────────────────────
describe('adminListUsers', () => {
  test('solo el admin', async () => {
    await expect(fns.adminListUsers.run(req(USER_CENTRO))).rejects.toThrow(/Solo el administrador/i);
    await expect(fns.adminListUsers.run({ data: {} })).rejects.toThrow(/iniciar sesión/i);
  });

  test('devuelve a todos, con la empresa también de quien está fuera de ANGED', async () => {
    await db.collection('users').doc(FUERA_UID).set({
      profile: { fullName: 'De Fuera', store: '', company: 'Mercadona', companyVerified: false, lastActiveAt: 5 },
      shifts: [{ date: '2026-01-01' }],
    });
    const { users } = await fns.adminListUsers.run(req(ADMIN_UID, {}, { admin: true }));
    expect(users.map((u) => u.uid).sort()).toEqual([ADMIN_UID, USER_BARNA, USER_CENTRO, FUERA_UID].sort());

    // Solo los campos del panel: nada de turnos ni teléfono.
    expect(users.find((u) => u.uid === FUERA_UID)).toEqual({
      uid: FUERA_UID, fullName: 'De Fuera', email: '', company: 'Mercadona', companyVerified: false,
      store: 'Sin tienda', platform: '', lastActiveAt: 5,
    });
    // Perfil sin los campos (antiguo): empresa vacía y verificada, nada inventado.
    expect(users.find((u) => u.uid === USER_CENTRO)).toMatchObject({ company: '', companyVerified: true, lastActiveAt: null });
  });
});
