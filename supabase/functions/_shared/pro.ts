/**
 * Lógica pura del entitlement `pro` (D-47), sin APIs de Deno: la usa `revenuecat.ts` en las Edge Functions y la
 * prueban las pruebas de Jest de la app.
 */

/** Cuánto se guarda en el servidor el resultado de RevenueCat por usuario, si es Pro. */
export const CACHE_PRO_MS = 5 * 60 * 1000;

/**
 * Si no es Pro, menos tiempo (D-60): así una compra nueva o el código de revisión se notan en el servidor casi al
 * instante, sin esperar los 5 minutos.
 */
export const CACHE_NO_PRO_MS = 30 * 1000;

/** Cuánto guardar un resultado. */
export const duracionCachePro = (pro: boolean): number => (pro ? CACHE_PRO_MS : CACHE_NO_PRO_MS);

/** Lee el entitlement `pro` de la respuesta de RevenueCat (v1 subscribers): activo si no venció. */
export function tieneProActivo(datos: unknown, ahora: number = Date.now()): boolean {
  const pro = (datos as { subscriber?: { entitlements?: Record<string, { expires_date?: string | null }> } } | null)?.subscriber?.entitlements?.pro;
  return !!pro && (!pro.expires_date || new Date(pro.expires_date).getTime() > ahora);
}
