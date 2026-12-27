// Entrar con Google/Apple (15-dic-2026): perfil del "completa tu alta", nonce de
// Apple, reconocimiento de cuentas sociales y mensajes de error.
import { describe, it, expect, vi } from 'vitest';
import { createHash } from 'node:crypto';

// socialLogin importa ../firebase, que arrancaría Firebase de verdad.
vi.mock('../../src/firebase', () => ({ auth: {} }));
vi.mock('@capacitor/core', () => ({ Capacitor: { getPlatform: () => 'web', isNativePlatform: () => false } }));

import {
  sha256Hex, sha256HexJs, esCuentaSocial, esCuentaDeApple, esCancelacion, mensajeErrorSocial, proveedoresSociales,
} from '../../src/services/socialLogin';
import { perfilDesdeFormulario } from '../../src/utils/perfilAlta';

const formulario = (campos) => ({ get: (k) => (k in campos ? campos[k] : null) });
const hashNode = (t) => createHash('sha256').update(t, 'utf8').digest('hex');

describe('SHA-256 del nonce de Apple', () => {
  it('la versión en JS coincide con la de Node en textos de todos los tamaños', () => {
    // 55, 56 y 64 bytes son los bordes del relleno (cabe o no la longitud en el bloque).
    const textos = ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'ñandú 😀', 'x'.repeat(1000)];
    for (const t of textos) {
      expect(sha256HexJs(new TextEncoder().encode(t))).toBe(hashNode(t));
    }
  });

  it('el vector oficial de "abc"', () => {
    expect(sha256HexJs(new TextEncoder().encode('abc')))
      .toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('sha256Hex (con crypto.subtle) da lo mismo', async () => {
    expect(await sha256Hex('hola nonce')).toBe(hashNode('hola nonce'));
  });
});

describe('cuentas de Google/Apple', () => {
  const con = (...ids) => ({ providerData: ids.map((providerId) => ({ providerId })) });

  it('reconoce Google y Apple, aunque además tengan contraseña', () => {
    expect(esCuentaSocial(con('google.com'))).toBe(true);
    expect(esCuentaSocial(con('apple.com'))).toBe(true);
    expect(esCuentaSocial(con('password', 'google.com'))).toBe(true);
  });

  it('una cuenta de correo NO es social (sigue con la auto-reparación de siempre)', () => {
    expect(esCuentaSocial(con('password'))).toBe(false);
    expect(esCuentaSocial(null)).toBe(false);
    expect(esCuentaSocial({})).toBe(false);
  });

  it('solo las de Apple tienen que revocar el acceso al borrarse', () => {
    expect(esCuentaDeApple(con('apple.com'))).toBe(true);
    expect(esCuentaDeApple(con('google.com', 'password'))).toBe(false);
  });

  it('en la web solo sale Google (Apple es solo para iPhone)', () => {
    expect(proveedoresSociales()).toEqual({ google: true, apple: false });
  });
});

describe('errores al entrar', () => {
  it('cerrar la ventana no es un error que haya que enseñar', () => {
    for (const e of [
      { code: 'auth/popup-closed-by-user' },
      { message: 'The user canceled the sign-in flow.' },
      { message: 'The operation couldn’t be completed. (com.apple.AuthenticationServices.AuthorizationError error 1001.)' },
      { message: 'activity is cancelled by the user.' },
    ]) {
      expect(esCancelacion(e)).toBe(true);
      expect(mensajeErrorSocial(e)).toBe('');
    }
  });

  it('cuenta ya creada con contraseña: le dice cómo entrar', () => {
    expect(mensajeErrorSocial({ code: 'auth/account-exists-with-different-credential' }))
      .toMatch(/correo y contraseña/);
  });

  it('Android sin la huella registrada no culpa al usuario', () => {
    expect(mensajeErrorSocial({ message: '[28444] Developer console is not set up correctly.' }))
      .toMatch(/aún no está disponible/);
  });

  it('cualquier otro fallo da un mensaje en español', () => {
    expect(mensajeErrorSocial({ code: 'auth/internal-error' })).toMatch(/No se ha podido entrar/);
  });
});

describe('perfil del alta (registro y "completa tu alta")', () => {
  const lista = ['Mercadona', 'Taller Pepe'];

  it('sin empresa no deja seguir', () => {
    expect(perfilDesdeFormulario(formulario({}), { email: 'a@b.es' })).toEqual({ error: 'Selecciona tu empresa.' });
  });

  it('ANGED sin rango no deja seguir (antes se colaba "Jefes")', () => {
    const r = perfilDesdeFormulario(formulario({ company: 'Supercor', store: 'X' }), { email: 'a@b.es' });
    expect(r).toEqual({ error: 'Selecciona tu rango.' });
  });

  it('ANGED: empresa, tienda, rango y fecha', () => {
    const { perfil } = perfilDesdeFormulario(
      formulario({ company: 'Supercor', rank: 'Jefes', store: 'Tienda 1', fullName: '  Ana Gil ', fechaAlta: '2026-03-01' }),
      { email: 'ana@x.es', otrasEmpresas: lista },
    );
    expect(perfil).toEqual({
      email: 'ana@x.es', fullName: 'Ana Gil', company: 'Supercor', store: 'Tienda 1', rank: 'Jefes', fechaAlta: '2026-03-01',
    });
    expect(perfil).not.toHaveProperty('companyVerified');
  });

  it('empresa de la lista: sin tienda ni rango y marcada como no verificada', () => {
    const { perfil } = perfilDesdeFormulario(formulario({ company: 'Mercadona', rank: 'Jefes' }), { email: 'a@b.es', otrasEmpresas: lista });
    expect(perfil).toMatchObject({ company: 'Mercadona', companyVerified: false, store: '', rank: '', fullName: 'Compañero/a' });
  });

  it('"Otra empresa" escrita igual que una de la lista se guarda con el nombre de la lista', () => {
    const { perfil } = perfilDesdeFormulario(
      formulario({ company: 'Otra empresa', companyName: 'taller  pepe' }),
      { email: 'a@b.es', otrasEmpresas: lista },
    );
    expect(perfil.company).toBe('Taller Pepe');
  });

  it('"Otra empresa" nueva se guarda limpia, para que la revise el admin', () => {
    const { perfil } = perfilDesdeFormulario(
      formulario({ company: 'Otra empresa', companyName: '  Bar   Pepa ' }),
      { email: 'a@b.es', otrasEmpresas: lista },
    );
    expect(perfil.company).toBe('Bar Pepa');
    expect(perfil.companyVerified).toBe(false);
  });
});
