/**
 * Edge Function `borrar-cuenta` (D-46): "Borrar mi cuenta y todos los datos" también en el servidor. Exige una
 * sesión de Supabase (anónima o con cuenta) y borra lo del usuario: uso del guía, reportes, exámenes y
 * constancias, y después el usuario mismo (con eso caduca su sesión). Las tablas además están ligadas al usuario
 * con borrado en cascada, así que nada queda suelto aunque se sume una tabla nueva.
 * Supabase inyecta SUPABASE_URL, SUPABASE_ANON_KEY y SUPABASE_SERVICE_ROLE_KEY.
 */
import { createClient } from '@supabase/supabase-js';

/** Tablas con datos del usuario (columna `usuario`), en el orden en que se borran. */
const TABLAS_DEL_USUARIO = ['agente_uso', 'reportes_ia', 'examenes_intentos', 'examenes_estado', 'constancias'] as const;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'metodo' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const usuarioCliente = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const {
    data: { user },
  } = await usuarioCliente.auth.getUser();
  if (!user) return json({ error: 'no_autorizado' }, 401);

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  try {
    for (const tabla of TABLAS_DEL_USUARIO) {
      const { error } = await admin.from(tabla).delete().eq('usuario', user.id);
      if (error) throw new Error(`${tabla}: ${error.message}`);
    }
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw new Error(`usuario: ${error.message}`);
    return json({ ok: true });
  } catch (e) {
    console.error('borrar-cuenta', e instanceof Error ? e.message : JSON.stringify(e));
    return json({ error: 'servidor' }, 500);
  }
});
