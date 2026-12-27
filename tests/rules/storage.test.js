// Tests de las REGLAS DE STORAGE (storage.rules): todo cerrado desde que se eliminaron
// las noticias y sus carteles (27-dic-2026).
// Se ejecuta con: npm run test:rules  (necesita Java 21, como los de Firestore).
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import { beforeAll, afterAll, describe, test } from 'vitest';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RUTAS = ['noticias/global.jpg', 'noticias-delegado/base1/nt1/cartel.jpg', 'otra/cosa.jpg'];

let testEnv;
const subir = (storage, ruta) =>
  Promise.resolve(storage.ref(ruta).put(new Uint8Array(16), { contentType: 'image/jpeg' }));

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-cuadrante',
    storage: { rules: readFileSync(join(__dirname, '..', '..', 'storage.rules'), 'utf8'), host: '127.0.0.1', port: 9199 },
  });
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    for (const ruta of RUTAS) await subir(ctx.storage(), ruta);
  });
});

afterAll(async () => {
  await testEnv.clearStorage();
  await testEnv.cleanup();
});

describe('Storage cerrado', () => {
  test.each(['usuario', 'admin', 'sin sesión'])('%s: ni leer ni subir', async (quien) => {
    const ctx = quien === 'sin sesión'
      ? testEnv.unauthenticatedContext()
      : testEnv.authenticatedContext('base1', quien === 'admin' ? { admin: true } : {});
    for (const ruta of RUTAS) {
      await assertFails(ctx.storage().ref(ruta).getMetadata());
      await assertFails(subir(ctx.storage(), ruta));
    }
  });
});
