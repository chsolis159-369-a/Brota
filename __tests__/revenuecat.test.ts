/** El servidor confirma Pro con RevenueCat (entitlement `pro`) y guarda el resultado unos minutos (D-47). */
import { CACHE_PRO_MS, tieneProActivo } from '../supabase/functions/_shared/pro';

const AHORA = Date.parse('2026-12-01T12:00:00Z');
const respuesta = (expira: string | null | undefined) => ({ subscriber: { entitlements: expira === undefined ? {} : { pro: { expires_date: expira } } } });

describe('entitlement pro en el servidor (D-47)', () => {
  it('activo si no venció o no tiene vencimiento', () => {
    expect(tieneProActivo(respuesta('2026-12-31T00:00:00Z'), AHORA)).toBe(true);
    expect(tieneProActivo(respuesta(null), AHORA)).toBe(true);
  });

  it('inactivo si venció, si no tiene el entitlement o si la respuesta no sirve', () => {
    expect(tieneProActivo(respuesta('2026-11-30T00:00:00Z'), AHORA)).toBe(false);
    expect(tieneProActivo(respuesta(undefined), AHORA)).toBe(false);
    expect(tieneProActivo(null, AHORA)).toBe(false);
  });

  it('la caché dura unos minutos (no una sesión entera)', () => {
    expect(CACHE_PRO_MS).toBeGreaterThanOrEqual(60_000);
    expect(CACHE_PRO_MS).toBeLessThanOrEqual(10 * 60_000);
  });
});
