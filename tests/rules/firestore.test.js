// Tests de REGLAS DE SEGURIDAD de Firestore.
// Arrancan un Firestore de mentira (el "emulador"), cargan tus firestore.rules,
// y comprueban quién PUEDE y quién NO PUEDE hacer cada cosa.
// Se ejecuta con: npm run test:rules  (necesita Java + firebase-tools).
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getCountFromServer, arrayUnion, arrayRemove, deleteField } from 'firebase/firestore';
import { beforeAll, afterAll, beforeEach, describe, test } from 'vitest';

const __dirname = dirname(fileURLToPath(import.meta.url));

let testEnv;

// --- Personajes de prueba ---
const JEFE = 'jefe1';   // Jefe de sección en Supercor / Centro / Frescos
const BASE = 'base1';   // Personal base en la MISMA sección
const BASE2 = 'base2';  // Otro personal base de la misma sección (no es jefe)
const BARNA = 'barna1'; // Personal base en OTRA tienda (Barcelona)
const PENDIENTE = 'pendiente1'; // Creada con la 3.14 (membership.active == false)
const FUERA = 'fuera1';         // Empresa de fuera de ANGED, sin tienda
const DELEGADO = 'delegado1';   // Tiene un doc antiguo en delegados/{uid}

const STOREKEY_CENTRO = 'Supercor_Centro_Frescos';
const STOREKEY_BARNA = 'Supercor_Barcelona_Frescos';

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-cuadrante',
    firestore: {
      rules: readFileSync(join(__dirname, '..', '..', 'firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

// Antes de cada test: BD limpia + datos sembrados (saltándose las reglas, como haría el backend).
beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', JEFE), {
      profile: { company: 'Supercor', store: 'Centro', section: 'Frescos', rank: 'Jefe de sección', fullName: 'Jefa Centro' },
    });
    await setDoc(doc(db, 'users', BASE), {
      profile: { company: 'Supercor', store: 'Centro', section: 'Frescos', rank: 'Personal base', fullName: 'Base Uno' },
    });
    await setDoc(doc(db, 'users', BASE2), {
      profile: { company: 'Supercor', store: 'Centro', section: 'Frescos', rank: 'Personal base', fullName: 'Base Dos' },
    });
    await setDoc(doc(db, 'users', BARNA), {
      profile: { company: 'Supercor', store: 'Barcelona', section: 'Frescos', rank: 'Personal base', fullName: 'Barna' },
    });
    // Cuenta creada con la app 3.14: nace "pendiente".
    await setDoc(doc(db, 'users', PENDIENTE), {
      profile: { company: 'Supercor', store: 'Centro', section: 'Frescos', rank: 'Personal base', fullName: 'Nuevo Sin Activar' },
      membership: { active: false, createdAt: 1 },
    });
    // Cuenta de una empresa de fuera de ANGED: sin tienda.
    await setDoc(doc(db, 'users', FUERA), {
      profile: { company: 'Mercadona', companyVerified: false, store: '', rank: '', fullName: 'De Fuera' },
      membership: { active: true, createdAt: 1 },
    });
    // Restos de las noticias y los delegados, eliminados el 27-dic-2026.
    await setDoc(doc(db, 'delegados', DELEGADO), { stores: ['Centro'], active: true });
    await setDoc(doc(db, 'noticiasTienda', 'nt1'), {
      title: 'Asamblea', desc: 'Reunión el viernes', stores: ['Centro'],
      authorUid: DELEGADO, createdAt: 1,
    });
    // Un turno propio de base1 y una petición pendiente suya.
    await setDoc(doc(db, 'users', BASE, 'shifts', '2026-06-10'), { date: '2026-06-10', type: 'work', hours: 8 });
    await setDoc(doc(db, 'requests', 'req1'), { uid: BASE, storeKey: STOREKEY_CENTRO, status: 'pending', date: '2026-06-15' });
    await setDoc(doc(db, 'noticias', 'n1'), { title: 'Aviso', createdAt: 1 });
  });
});

// Atajo: BD autenticada como cierto usuario (con claims opcionales).
const as = (uid, claims = {}) => testEnv.authenticatedContext(uid, claims).firestore();

describe('Perfiles de usuario (lectura PRIVADA)', () => {
  test('un compañero (no jefe) NO puede leer el perfil de otro de su tienda (privacidad: email/fcmToken)', async () => {
    await assertFails(getDoc(doc(as(BASE), 'users', BASE2)));
  });

  // SEGURIDAD (escalada de privilegios): el rango lo autoelige el usuario y NO está
  // verificado, así que ni siquiera un "Jefe de sección" puede leer perfiles ajenos
  // desde el cliente. Si esto pasara, cualquiera se autoproclamaría jefe y filtraría PII.
  test('un "jefe" (rango autodeclarado) NO puede leer el perfil de su supuesto subordinado', async () => {
    await assertFails(getDoc(doc(as(JEFE), 'users', BASE)));
  });

  test('un empleado NO puede leer un perfil de OTRA tienda', async () => {
    await assertFails(getDoc(doc(as(BASE), 'users', BARNA)));
  });

  test('cada usuario puede leer su propio perfil', async () => {
    await assertSucceeds(getDoc(doc(as(BARNA), 'users', BARNA)));
  });
});

describe('Turnos', () => {
  // El rango autodeclarado tampoco permite tocar los turnos de otro (anti-escalada).
  test('un "jefe" (rango autodeclarado) NO puede escribir el turno de su supuesto subordinado', async () => {
    await assertFails(
      setDoc(doc(as(JEFE), 'users', BASE, 'shifts', '2026-06-15'), { date: '2026-06-15', type: 'rest', hours: 0 })
    );
  });

  test('un compañero (no jefe) NO puede escribir el turno de otro', async () => {
    await assertFails(
      setDoc(doc(as(BASE2), 'users', BASE, 'shifts', '2026-06-15'), { date: '2026-06-15', type: 'rest', hours: 0 })
    );
  });

  test('un compañero (no jefe) NO puede leer los turnos de otro', async () => {
    await assertFails(getDoc(doc(as(BASE2), 'users', BASE, 'shifts', '2026-06-10')));
  });

  test('cada uno SÍ puede leer sus propios turnos', async () => {
    await assertSucceeds(getDoc(doc(as(BASE), 'users', BASE, 'shifts', '2026-06-10')));
  });

  test('NO se puede guardar un turno con tipo inválido (validación de forma)', async () => {
    await assertFails(
      setDoc(doc(as(BASE), 'users', BASE, 'shifts', '2026-06-11'), { date: '2026-06-11', type: 'hackeo', hours: 0 })
    );
  });

  test('SÍ se puede guardar un turno propio con forma válida', async () => {
    await assertSucceeds(
      setDoc(doc(as(BASE), 'users', BASE, 'shifts', '2026-06-12'), { date: '2026-06-12', type: 'work', hours: 8 })
    );
  });
});

describe('Turnos mensuales (shiftMonths, modelo v2)', () => {
  const MES = { month: '2026-06', days: { '10': { type: 'work', hours: 8, isHA: false } } };

  test('el dueño SÍ puede escribir su doc mensual con forma válida', async () => {
    await assertSucceeds(
      setDoc(doc(as(BASE), 'users', BASE, 'shiftMonths', '2026-06'), MES)
    );
  });

  test('el dueño SÍ puede leer sus docs mensuales', async () => {
    await assertSucceeds(getDoc(doc(as(BASE), 'users', BASE, 'shiftMonths', '2026-06')));
  });

  test('un compañero NO puede leer los turnos mensuales de otro', async () => {
    await assertFails(getDoc(doc(as(BASE2), 'users', BASE, 'shiftMonths', '2026-06')));
  });

  test('un compañero NO puede escribir los turnos mensuales de otro', async () => {
    await assertFails(
      setDoc(doc(as(BASE2), 'users', BASE, 'shiftMonths', '2026-06'), MES)
    );
  });

  test('NO se puede escribir un doc mensual con campos extra (forma controlada)', async () => {
    await assertFails(
      setDoc(doc(as(BASE), 'users', BASE, 'shiftMonths', '2026-06'), { ...MES, hacked: true })
    );
  });

  test('NO se puede escribir un doc mensual con month inválido', async () => {
    await assertFails(
      setDoc(doc(as(BASE), 'users', BASE, 'shiftMonths', 'x'), { month: 'x', days: {} })
    );
  });

  // La migración y Fichar deben funcionar también para cuentas pendientes
  // (el detalle por día lo controla la interfaz; ver comentario en las reglas).
  test('una cuenta pendiente SÍ puede escribir su doc mensual (migración + Fichar)', async () => {
    await assertSucceeds(
      setDoc(doc(as(PENDIENTE), 'users', PENDIENTE, 'shiftMonths', '2026-06'), MES)
    );
  });
});

describe('Peticiones (días libres)', () => {
  // La aprobación por responsables se hará por Cloud Function cuando se reactive; desde
  // el cliente, un rango autodeclarado NO puede tocar la petición de otro (anti-escalada).
  test('un "jefe" (rango autodeclarado) NO puede aprobar la petición de otro desde el cliente', async () => {
    await assertFails(updateDoc(doc(as(JEFE), 'requests', 'req1'), { status: 'approved' }));
  });

  test('un compañero (no jefe, no dueño) NO puede aprobar la petición de otro', async () => {
    await assertFails(updateDoc(doc(as(BASE2), 'requests', 'req1'), { status: 'approved' }));
  });

  test('el dueño SÍ puede retocar su propia petición (p.ej. la nota)', async () => {
    await assertSucceeds(updateDoc(doc(as(BASE), 'requests', 'req1'), { note: 'cita médica' }));
  });

  // status lo gestionará el backend cuando exista flujo de aprobación: si el dueño
  // pudiera tocarlo, se autoaprobaría con una llamada REST. Para cancelar, borra.
  test('el dueño NO puede cambiar el status de su petición (nadie se autoaprueba)', async () => {
    await assertFails(updateDoc(doc(as(BASE), 'requests', 'req1'), { status: 'approved' }));
  });

  test('alguien de OTRA tienda NO puede leer la petición', async () => {
    await assertFails(getDoc(doc(as(BARNA), 'requests', 'req1')));
  });

  test('un usuario SÍ puede crear su propia petición con su storeKey real', async () => {
    await assertSucceeds(
      setDoc(doc(as(BASE), 'requests', 'nueva'), { uid: BASE, storeKey: STOREKEY_CENTRO, status: 'pending', date: '2026-06-20' })
    );
  });

  test('un usuario NO puede falsear el storeKey (enrutar a otra sección)', async () => {
    await assertFails(
      setDoc(doc(as(BASE), 'requests', 'falsa'), { uid: BASE, storeKey: STOREKEY_BARNA, status: 'pending', date: '2026-06-20' })
    );
  });

  test('un usuario NO puede crear una petición a nombre de OTRO', async () => {
    await assertFails(
      setDoc(doc(as(BASE), 'requests', 'suplantada'), { uid: BASE2, storeKey: STOREKEY_CENTRO, status: 'pending', date: '2026-06-20' })
    );
  });

  test('al actualizar una petición NO se puede cambiar el dueño (uid inmutable)', async () => {
    await assertFails(
      updateDoc(doc(as(BASE), 'requests', 'req1'), { uid: BASE2 })
    );
  });
});

describe('Alta de una cuenta', () => {
  const perfil = { company: 'Supercor', store: 'Centro', fullName: 'Recién Llegado' };

  test('cada uno crea la suya: la app actual, la 3.14 y sin el campo membership', async () => {
    await assertSucceeds(setDoc(doc(as('n1'), 'users', 'n1'), { profile: perfil, membership: { active: true, createdAt: 2 } }));
    await assertSucceeds(setDoc(doc(as('n2'), 'users', 'n2'), { profile: perfil, membership: { active: false, createdAt: 2 } }));
    await assertSucceeds(setDoc(doc(as('n3'), 'users', 'n3'), { profile: perfil }));
  });

  test('nadie crea la de otro, ni sin sesión', async () => {
    await assertFails(setDoc(doc(as(BASE), 'users', 'ajeno'), { profile: perfil }));
    await assertFails(setDoc(doc(testEnv.unauthenticatedContext().firestore(), 'users', 'ajeno'), { profile: perfil }));
  });
});

// El convenio depende de esta marca: solo la cambia la function cambiarMiTienda.
describe('Empresas de fuera de ANGED: la marca no se quita desde el cliente', () => {
  // FUERA se siembra en el beforeEach común: si se sembrara aquí con un beforeAll,
  // el clearFirestore() de cada test lo borraría y estos tests pasarían por el
  // motivo equivocado (denegar una edición sobre un documento que no existe).
  test('el documento de partida existe y es editable por su dueño', async () => {
    await assertSucceeds(
      updateDoc(doc(as(FUERA), 'users', FUERA), { 'profile.fullName': 'Sigo Existiendo' })
    );
  });

  test('NO puede quitarse la marca de empresa no verificada', async () => {
    await assertFails(
      updateDoc(doc(as(FUERA), 'users', FUERA), { 'profile.companyVerified': true })
    );
  });

  test('NO puede BORRAR la marca reescribiendo el perfil entero', async () => {
    await assertFails(
      updateDoc(doc(as(FUERA), 'users', FUERA), {
        profile: { company: 'Supercor', store: 'Centro', rank: 'Jefes', fullName: 'De Fuera' },
      })
    );
  });

  test('NO puede ponerse una tienda real', async () => {
    await assertFails(
      updateDoc(doc(as(FUERA), 'users', FUERA), { 'profile.store': 'Centro' })
    );
  });

  test('SÍ puede editar lo suyo: nombre, empresa y objetivos a mano', async () => {
    await assertSucceeds(
      updateDoc(doc(as(FUERA), 'users', FUERA), {
        'profile.fullName': 'Nombre Nuevo',
        'profile.company': 'Carrefour',
        'profile.customTargets': { horas: 1800 },
      })
    );
  });

  // Este es el que de verdad importa: replica lo que escribe la app. SettingsView
  // llama a saveToCloud({ profile: { ...user, ...updates } }), o sea el mapa
  // ENTERO del perfil (con el uid dentro, que useAuth le añade al leerlo). Si esta
  // forma no pasara las reglas, Ajustes quedaría roto en producción para ellos.
  test('la escritura REAL de Ajustes (perfil entero) pasa las reglas', async () => {
    await assertSucceeds(
      setDoc(doc(as(FUERA), 'users', FUERA), {
        profile: {
          uid: FUERA,
          company: 'Carrefour',
          companyVerified: false,
          store: '',
          rank: '',
          fullName: 'De Fuera',
          customTargets: { horas: 1800, trabajados: 240 },
        },
      }, { merge: true })
    );
  });

  test('sigue sin poder tocar su membership', async () => {
    await assertFails(
      updateDoc(doc(as(FUERA), 'users', FUERA), { membership: { active: true, hack: 1 } })
    );
  });

  test('una cuenta de la 3.14 tampoco', async () => {
    await assertFails(
      updateDoc(doc(as(PENDIENTE), 'users', PENDIENTE), { membership: { active: true } })
    );
  });

  test('una cuenta pendiente SÍ puede editar su perfil y ajustes (sin tocar membership)', async () => {
    await assertSucceeds(
      updateDoc(doc(as(PENDIENTE), 'users', PENDIENTE), { settings: { notifications: true } })
    );
  });

  test('una cuenta de la 3.14 registra jornada, libres y vacaciones sin esperar a nadie', async () => {
    for (const [dia, type] of [['20', 'work'], ['21', 'rest'], ['22', 'vacation']]) {
      await assertSucceeds(
        setDoc(doc(as(PENDIENTE), 'users', PENDIENTE, 'shifts', `2026-06-${dia}`), { date: `2026-06-${dia}`, type, hours: 0 })
      );
    }
  });

  test('una cuenta SIN membership (usuario de antes del sistema) SÍ sigue creando turnos', async () => {
    await assertSucceeds(
      setDoc(doc(as(BASE), 'users', BASE, 'shifts', '2026-06-22'), { date: '2026-06-22', type: 'work', hours: 8 })
    );
  });

  test('un usuario normal (aunque sea de la misma tienda) NO puede tocar el membership de otro', async () => {
    await assertFails(
      updateDoc(doc(as(BASE), 'users', PENDIENTE), { membership: { active: true } })
    );
  });

});

// De la tienda salen los festivos y el convenio: la cambia la function cambiarMiTienda,
// que comprueba que existe y que es de esa empresa.
describe('La tienda no se puede cambiar desde el cliente', () => {
  test('un usuario NO puede cambiarse de tienda', async () => {
    await assertFails(
      updateDoc(doc(as(BASE), 'users', BASE), { 'profile.store': 'Barcelona' })
    );
  });

  test('tampoco reescribiendo el perfil entero de una vez', async () => {
    await assertFails(
      setDoc(doc(as(BASE), 'users', BASE), {
        profile: { company: 'Supercor', store: 'Barcelona', section: 'Frescos', rank: 'Personal base', fullName: 'Base Uno' },
      })
    );
  });

  test('ni quitándose la tienda para volver a elegirla', async () => {
    await assertFails(
      updateDoc(doc(as(BASE), 'users', BASE), { 'profile.store': '' })
    );
  });

  // Blindar la tienda no puede haber bloqueado el resto de Ajustes.
  test('el resto del perfil se sigue pudiendo editar (misma tienda)', async () => {
    await assertSucceeds(
      updateDoc(doc(as(BASE), 'users', BASE), { 'profile.section': 'Charcutería', 'profile.rank': 'Jefe de sección' })
    );
  });

  // Forma EXACTA en que escribe la app: saveUserData hace setDoc({profile: {...user,
  // ...cambios}}, {merge:true}), o sea reenvía el perfil ENTERO en cada ajuste. Si el
  // candado de la tienda rechazara esto, se caería la pantalla de Ajustes al completo.
  test('el guardado real de Ajustes (perfil entero con merge) sigue funcionando', async () => {
    await assertSucceeds(
      setDoc(
        doc(as(BASE), 'users', BASE),
        { profile: { company: 'Supercor', store: 'Centro', section: 'Sala', rank: 'Personal base', fullName: 'Base Uno' } },
        { merge: true }
      )
    );
  });

  test('el admin SÍ puede mover a alguien de tienda (soporte)', async () => {
    await assertSucceeds(
      updateDoc(doc(as('admin1', { admin: true }), 'users', BASE), { 'profile.store': 'Barcelona' })
    );
  });

  // Forma EXACTA en que el cliente registra su dispositivo para las push (ver
  // saveDeviceToken en useNotifications): añade al array y borra el campo viejo de
  // un solo token. Si el candado de la tienda rechazara esto, el móvil no se
  // guardaría nunca y no llegaría ninguna notificación.
  test('un usuario puede registrar su token de push (array + borrar el campo viejo)', async () => {
    await assertSucceeds(
      updateDoc(doc(as(BASE), 'users', BASE), {
        'profile.fcmTokens': arrayUnion('token-de-este-movil'),
        'profile.fcmToken': deleteField(),
      })
    );
  });

  test('y retirarlo al cerrar sesión', async () => {
    await assertSucceeds(
      updateDoc(doc(as(BASE), 'users', BASE), {
        'profile.fcmTokens': arrayRemove('token-de-este-movil'),
      })
    );
  });
});

describe('Noticias, delegados y censo: eliminados', () => {
  test('ni siquiera quien era delegado puede leer nada', async () => {
    for (const uid of [BASE, DELEGADO]) {
      await assertFails(getDoc(doc(as(uid), 'noticias', 'n1')));
      await assertFails(getDoc(doc(as(uid), 'noticiasTienda', 'nt1')));
      await assertFails(getDoc(doc(as(uid), 'delegados', DELEGADO)));
      await assertFails(getDoc(doc(as(uid), 'censos', DELEGADO)));
    }
  });

  test('ni publicar, ni apuntar a nadie, ni nombrarse delegado', async () => {
    const db = as(DELEGADO);
    await assertFails(setDoc(doc(db, 'noticiasTienda', 'nt2'), { title: 'Aviso', desc: 'x', stores: ['Centro'], authorUid: DELEGADO, createdAt: 2 }));
    await assertFails(setDoc(doc(db, 'noticias', 'n2'), { title: 'Aviso', createdAt: 2 }));
    await assertFails(setDoc(doc(db, 'censos', DELEGADO), { prospects: {}, updatedAt: 1 }));
    await assertFails(setDoc(doc(as(BASE), 'delegados', BASE), { stores: ['Centro'], active: true }));
  });
});

describe('Admin (custom claim)', () => {
  test('un admin (token.admin) puede leer cualquier perfil, incluso de otra tienda', async () => {
    await assertSucceeds(getDoc(doc(as('admin1', { admin: true }), 'users', BARNA)));
  });
});

describe('Lista de empresas que añade el admin (config/empresas)', () => {
  const EMPRESAS = 'empresas';

  test('cualquiera, incluso sin sesión, puede leerla (sale en el alta)', async () => {
    await assertSucceeds(getDoc(doc(as(BASE), 'config', EMPRESAS)));
    await assertSucceeds(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'config', EMPRESAS)));
  });

  test('el admin puede añadir y quitar empresas', async () => {
    const db = as('admin1', { admin: true });
    await assertSucceeds(setDoc(doc(db, 'config', EMPRESAS), { otras: arrayUnion('Bar Paco') }, { merge: true }));
    await assertSucceeds(setDoc(doc(db, 'config', EMPRESAS), { otras: arrayRemove('Bar Paco') }, { merge: true }));
  });

  test('un usuario normal NO puede tocarla', async () => {
    await assertFails(setDoc(doc(as(FUERA), 'config', EMPRESAS), { otras: arrayUnion('Mi empresa') }, { merge: true }));
    await assertFails(setDoc(doc(as(BASE), 'config', EMPRESAS), { otras: [] }));
  });

  test('las demás claves de config siguen cerradas', async () => {
    await assertFails(getDoc(doc(as(BASE), 'config', 'otra')));
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'config', 'otra')));
  });
});

// Plan elegido (27-dic-2026, src/services/interes.js): va en el documento del usuario.
describe('Interés por los planes (users/{uid}.interes)', () => {
  const campos = { 'interes.visto': 1, 'interes.respuesta': 'anual', 'interes.en': 1 };

  test('cada uno apunta el suyo, también con la cuenta sin activar o de otra empresa', async () => {
    await assertSucceeds(updateDoc(doc(as(BASE), 'users', BASE), campos));
    await assertSucceeds(updateDoc(doc(as(PENDIENTE), 'users', PENDIENTE), campos));
    await assertSucceeds(updateDoc(doc(as(FUERA), 'users', FUERA), campos));
  });

  test('nadie apunta el de otro', async () => {
    await assertFails(updateDoc(doc(as(BASE), 'users', BASE2), campos));
  });

  test('solo el admin puede contarlos', async () => {
    const anuales = (db) => query(collection(db, 'users'), where('interes.respuesta', '==', 'anual'));
    await assertSucceeds(getCountFromServer(anuales(as('admin1', { admin: true }))));
    await assertFails(getCountFromServer(anuales(as(BASE))));
  });
});
