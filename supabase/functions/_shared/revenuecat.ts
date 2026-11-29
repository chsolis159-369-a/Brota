/**
 * Pro se valida en el servidor con RevenueCat (entitlement `pro`). Sin REVENUECAT_SECRET_KEY (antes de H5),
 * nadie es Pro para el servidor. Usa `Deno.env`: solo para las Edge Functions.
 */
export async function esPro(usuario: string): Promise<boolean> {
  const clave = Deno.env.get('REVENUECAT_SECRET_KEY');
  if (!clave) return false;
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(usuario)}`, {
    headers: { Authorization: `Bearer ${clave}` },
  });
  if (!res.ok) return false;
  const datos = await res.json();
  const pro = datos?.subscriber?.entitlements?.pro;
  return !!pro && (!pro.expires_date || new Date(pro.expires_date).getTime() > Date.now());
}
