/**
 * Edge Function `clima` (D-51): el pronóstico de Open-Meteo con su plan comercial, porque el gratis no permite
 * apps con suscripciones o anuncios. La clave (secreto OPEN_METEO_API_KEY) vive solo acá, nunca en la app.
 * - No pide sesión (`verify_jwt = false` en config.toml): el clima se ve en Hoy desde el primer día, sin crear una
 *   cuenta. Solo acepta coordenadas y arma siempre la misma consulta, así no sirve de intermediario para otra cosa.
 * - Las coordenadas llegan redondeadas a cerca de 1 km (y se vuelven a redondear acá). No se guardan en ninguna
 *   base ni se escriben en el registro; cada pronóstico queda 30 minutos en memoria para no repetir la consulta.
 * - Sin la clave responde 503 `sin_clave`, y la app pide el pronóstico directo al plan gratis: sirve para probar,
 *   no para publicar (README y docs/play/checklist.md).
 */
import { coordenadasClima, urlOpenMeteo } from '../_shared/clima.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const JSON_CORS = { ...CORS, 'Content-Type': 'application/json' };
const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: JSON_CORS });

/** Cuánto se guarda cada pronóstico en memoria, y cuántos como mucho. */
const VIGENCIA_MS = 30 * 60 * 1000;
const MAX_GUARDADOS = 5000;
const guardados = new Map<string, { hasta: number; cuerpo: string }>();

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'metodo' }, 405);

  const clave = Deno.env.get('OPEN_METEO_API_KEY');
  if (!clave) return json({ error: 'sin_clave' }, 503);

  let pedido: { lat?: unknown; lon?: unknown } | null;
  try {
    pedido = (await req.json()) as { lat?: unknown; lon?: unknown } | null;
  } catch {
    return json({ error: 'pedido' }, 400);
  }
  const c = coordenadasClima(pedido?.lat, pedido?.lon);
  if (!c) return json({ error: 'pedido' }, 400);

  const id = `${c.lat},${c.lon}`;
  const ahora = Date.now();
  const guardado = guardados.get(id);
  if (guardado && guardado.hasta > ahora) return new Response(guardado.cuerpo, { headers: JSON_CORS });

  try {
    const res = await fetch(urlOpenMeteo(c, clave));
    if (!res.ok) {
      // Sin la dirección: lleva la clave y las coordenadas.
      console.error(`clima: Open-Meteo respondió ${res.status}`);
      return json({ error: 'proveedor' }, 502);
    }
    const datos = (await res.json()) as { current?: unknown; daily?: unknown } | null;
    if (!datos?.current || !datos.daily) return json({ error: 'proveedor' }, 502);
    // Solo lo que usa la app.
    const cuerpo = JSON.stringify({ current: datos.current, daily: datos.daily });
    if (guardados.size >= MAX_GUARDADOS) guardados.clear();
    guardados.set(id, { hasta: ahora + VIGENCIA_MS, cuerpo });
    return new Response(cuerpo, { headers: JSON_CORS });
  } catch {
    // El mensaje de error de fetch incluye la dirección (con la clave): no se escribe.
    console.error('clima: sin respuesta de Open-Meteo');
    return json({ error: 'proveedor' }, 502);
  }
});
