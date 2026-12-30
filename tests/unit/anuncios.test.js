import { describe, it, expect } from 'vitest';
import { tocaAnuncio, ESPERA_AL_ABRIR, ENTRE_ANUNCIOS } from '../../src/utils/anuncios';

describe('cuándo toca anuncio', () => {
  const abierta = 1_000_000;
  it('no antes de 30 s desde que se abre', () => {
    expect(tocaAnuncio({ ahora: abierta + ESPERA_AL_ABRIR - 1, abierta, ultimo: null })).toBe(false);
    expect(tocaAnuncio({ ahora: abierta + ESPERA_AL_ABRIR, abierta, ultimo: null })).toBe(true);
  });
  it('después, como mucho uno cada 5 minutos', () => {
    const ultimo = abierta + ESPERA_AL_ABRIR;
    expect(tocaAnuncio({ ahora: ultimo + ENTRE_ANUNCIOS - 1, abierta, ultimo })).toBe(false);
    expect(tocaAnuncio({ ahora: ultimo + ENTRE_ANUNCIOS, abierta, ultimo })).toBe(true);
  });
  it('al volver a la app se esperan otros 30 s aunque hayan pasado los 5 minutos', () => {
    expect(tocaAnuncio({ ahora: abierta + 10, abierta, ultimo: abierta - ENTRE_ANUNCIOS })).toBe(false);
  });
});
