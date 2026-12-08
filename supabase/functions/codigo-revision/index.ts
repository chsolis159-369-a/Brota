/**
 * Edge Function `codigo-revision` (D-60): activa Pro con el código de acceso que se le da a Google para revisar la
 * app sin pagar. Exige una sesión de Supabase (la cuenta anónima de la app). Si el código coincide con el secreto
 * CODIGO_REVISION, le pide a RevenueCat (clave secreta V1, REVENUECAT_SECRET_KEY) el entitlement `pro` para esa
 * cuenta por DIAS_PRO_REVISION días. El código se puede usar en cualquier teléfono y las veces que haga falta.
 * Respuestas: 200 { ok, hasta, dias }, 403 código inválido, 429 demasiados intentos, 503 sin configurar.
 * Supabase inyecta SUPABASE_URL y SUPABASE_ANON_KEY.
 */
import { createClient } from '@supabase/supabase-js';

import { codigoCoincide, DIAS_PRO_REVISION, finRevision, INTENTOS_FALLIDOS_HORA, urlPromocional } from '../_shared/revision.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

/** Intentos fallidos por cuenta en la última hora (en la memoria de la función). */
const fallidos = new Map<string, { n: number; desde: number }>();
const HORA = 60 * 60 * 1000;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'metodo' }, 405);

  const esperado = Deno.env.get('CODIGO_REVISION');
  const claveRevenueCat = Deno.env.get('REVENUECAT_SECRET_KEY');
  if (!esperado || !claveRevenueCat) return json({ error: 'no_disponible' }, 503);

  const usuarioCliente = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const {
    data: { user },
  } = await usuarioCliente.auth.getUser();
  if (!user) return json({ error: 'no_autorizado' }, 401);

  const ahora = Date.now();
  const registro = fallidos.get(user.id);
  if (registro && ahora - registro.desde < HORA && registro.n >= INTENTOS_FALLIDOS_HORA) return json({ error: 'intentos' }, 429);

  let codigo: unknown;
  try {
    codigo = ((await req.json()) as { codigo?: unknown } | null)?.codigo;
  } catch {
    return json({ error: 'pedido' }, 400);
  }
  if (!codigoCoincide(codigo, esperado)) {
    const vigente = registro && ahora - registro.desde < HORA ? registro : { n: 0, desde: ahora };
    fallidos.set(user.id, { n: vigente.n + 1, desde: vigente.desde });
    if (fallidos.size > 5000) for (const [k, v] of fallidos) if (ahora - v.desde >= HORA) fallidos.delete(k);
    return json({ error: 'invalido' }, 403);
  }
  fallidos.delete(user.id);

  const hasta = finRevision(ahora);
  try {
    const res = await fetch(urlPromocional(user.id), {
      method: 'POST',
      headers: { Authorization: `Bearer ${claveRevenueCat}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ end_time_ms: hasta }),
    });
    if (!res.ok) {
      // Sin el cuerpo: puede traer datos de la cuenta.
      console.error(`codigo-revision: RevenueCat respondió ${res.status}`);
      return json({ error: 'revenuecat' }, 502);
    }
  } catch {
    console.error('codigo-revision: sin respuesta de RevenueCat');
    return json({ error: 'revenuecat' }, 502);
  }
  return json({ ok: true, hasta, dias: DIAS_PRO_REVISION });
});
