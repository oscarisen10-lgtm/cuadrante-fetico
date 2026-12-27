import { beforeEach, describe, expect, it, vi } from 'vitest';

const { esNativa, deleteInstance } = vi.hoisted(() => ({ esNativa: vi.fn(), deleteInstance: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: esNativa } }));
vi.mock('@capacitor-community/fcm', () => ({ FCM: { deleteInstance } }));

import { darDeBajaNoticias } from '../../src/services/bajaNoticias';

describe('baja de los avisos de noticias', () => {
  beforeEach(() => {
    const datos = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (k) => datos.get(k) ?? null,
      setItem: (k, v) => datos.set(k, v),
    });
    esNativa.mockReturnValue(true);
    deleteInstance.mockReset().mockResolvedValue();
  });

  it('en la web no hace nada', async () => {
    esNativa.mockReturnValue(false);
    expect(await darDeBajaNoticias()).toBe(false);
    expect(deleteInstance).not.toHaveBeenCalled();
  });

  it('en el móvil lo hace una sola vez', async () => {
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
