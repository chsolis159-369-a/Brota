/**
 * Pro se valida en el servidor con RevenueCat (entitlement `pro`). Sin REVENUECAT_SECRET_KEY, nadie es Pro para
 * el servidor. Usa `Deno.env`: solo para las Edge Functions (la lógica pura está en `pro.ts`).
 *
 * Caché (D-47): el resultado se guarda unos minutos por usuario en la memoria de la función, para no consultar a
 * RevenueCat en cada pregunta al guía. Una compra nueva puede tardar hasta ese tiempo en notarse en el servidor
 * (la app ya la ve al instante). Si RevenueCat falla, no se guarda: se vuelve a consultar en la próxima.
 */
import { CACHE_PRO_MS, tieneProActivo } from './pro.ts';

const cache = new Map<string, { pro: boolean; hasta: number }>();

export async function esPro(usuario: string): Promise<boolean> {
  const clave = Deno.env.get('REVENUECAT_SECRET_KEY');
  if (!clave) return false;
  const ahora = Date.now();
  const guardado = cache.get(usuario);
  if (guardado && guardado.hasta > ahora) return guardado.pro;
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(usuario)}`, {
    headers: { Authorization: `Bearer ${clave}` },
  });
  if (!res.ok) return false;
  const pro = tieneProActivo(await res.json(), ahora);
  cache.set(usuario, { pro, hasta: ahora + CACHE_PRO_MS });
  // La memoria de la función es chica: se descartan las entradas vencidas cuando crece.
  if (cache.size > 5000) for (const [k, v] of cache) if (v.hasta <= ahora) cache.delete(k);
  return pro;
}
