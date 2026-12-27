import { beforeEach, describe, expect, it, vi } from 'vitest';

const { plataforma, deleteInstance } = vi.hoisted(() => ({ plataforma: vi.fn(), deleteInstance: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { getPlatform: plataforma } }));
vi.mock('@capacitor-community/fcm', () => ({ FCM: { deleteInstance } }));

import { darDeBajaNoticias } from '../../src/services/bajaNoticias';

describe('baja de los avisos de noticias', () => {
  beforeEach(() => {
    const datos = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (k) => datos.get(k) ?? null,
      setItem: (k, v) => datos.set(k, v),
    });
    plataforma.mockReturnValue('android');
    deleteInstance.mockReset().mockResolvedValue();
  });

  it.each(['web', 'ios'])('en %s no hace nada', async (p) => {
    plataforma.mockReturnValue(p);
    expect(await darDeBajaNoticias()).toBe(false);
    expect(deleteInstance).not.toHaveBeenCalled();
  });

  it('en Android lo hace una sola vez', async () => {
    expect(await darDeBajaNoticias()).toBe(true);
    expect(await darDeBajaNoticias()).toBe(false);
    expect(deleteInstance).toHaveBeenCalledTimes(1);
  });

  it('si falla no rompe el arranque y lo reintenta la próxima vez', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    deleteInstance.mockRejectedValueOnce(new Error('sin conexión'));
    expect(await darDeBajaNoticias()).toBe(false);
    expect(await darDeBajaNoticias()).toBe(true);
  });
});
