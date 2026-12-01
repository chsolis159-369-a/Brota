/**
 * Lógica pura del entitlement `pro` (D-47), sin APIs de Deno: la usa `revenuecat.ts` en las Edge Functions y la
 * prueban las pruebas de Jest de la app.
 */

/** Cuánto se guarda en el servidor el resultado de RevenueCat por usuario. */
export const CACHE_PRO_MS = 5 * 60 * 1000;

/** Lee el entitlement `pro` de la respuesta de RevenueCat (v1 subscribers): activo si no venció. */
export function tieneProActivo(datos: unknown, ahora: number = Date.now()): boolean {
  const pro = (datos as { subscriber?: { entitlements?: Record<string, { expires_date?: string | null }> } } | null)?.subscriber?.entitlements?.pro;
  return !!pro && (!pro.expires_date || new Date(pro.expires_date).getTime() > ahora);
}
