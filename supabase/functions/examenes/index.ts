/**
 * Edge Function `examenes` (H4): los exámenes se resuelven en el servidor, para que no se puedan hacer
 * trampas. Exige una sesión de Supabase (anónima o con cuenta). Recibe `{ accion, ... }`:
 * - `estado`: por examen, intentos de hoy, mejor marca, aprobado, fecha y puntos; y el intento abierto.
 * - `iniciar` `{ examen, aprobados }`: valida los requisitos (módulos aprobados, que manda el teléfono hasta
 *   que se sincronicen en H6; exámenes previos; Pro para el final, con RevenueCat), cuenta el intento,
 *   sortea y devuelve las preguntas SIN la correcta, la hora del servidor y el vencimiento. Si hay un
 *   intento abierto, lo devuelve (retomar).
 * - `responder` `{ intento, indice, opcion }`: guarda la respuesta de la pregunta siguiente (sin volver
 *   atrás). Si llega vencido, corrige con lo respondido.
 * - `finalizar` `{ intento }`: corrige y devuelve el resultado con las correctas y las explicaciones.
 * - `abandonar` `{ intento }`: "Salir" del prototipo: el intento cuenta y no se guarda resultado.
 * - `borrar`: borra los exámenes del usuario ("Borrar mi cuenta y todos los datos").
 */
import { createClient } from '@supabase/supabase-js';

import banco from '../_shared/banco.json' with { type: 'json' };
import {
  INTENTOS_DIA,
  cerrarIntento,
  diaArgentina,
  examenPorId,
  minutosExamen,
  modulosDelExamen,
  poolDelExamen,
  preguntasPublicas,
  respuestaValida,
  sortearExamen,
  vencido,
  EXAMENES,
  type EstadoGuardado,
  type ModuloBanco,
  type PreguntaExamen,
} from '../_shared/examenes.ts';
import { esPro } from '../_shared/revenuecat.ts';

const MODULOS = (banco as { modulos: ModuloBanco[] }).modulos;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

type Intento = {
  id: string;
  usuario: string;
  examen_id: string;
  inicio: string;
  vence: string;
  fin: string | null;
  preguntas: PreguntaExamen[];
  respuestas: number[];
};

type FilaEstado = {
  examen_id: string;
  mejor: number;
  aprobado: boolean;
  fecha: string | null;
  puntos: number;
  dia: string | null;
  intentos: number;
  vistas: string[];
  hist: EstadoGuardado['hist'];
};

const publico = (i: Intento) => ({
  id: i.id,
  examen: i.examen_id,
  preguntas: preguntasPublicas(i.preguntas),
  respondidas: i.respuestas.length,
  inicio: i.inicio,
  vence: i.vence,
  ahora: new Date().toISOString(),
});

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

  let cuerpo: Record<string, unknown>;
  try {
    cuerpo = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ error: 'pedido_invalido' }, 400);
  }
  const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const leerEstados = async (): Promise<FilaEstado[]> => {
    const { data, error } = await db.from('examenes_estado').select('*').eq('usuario', user.id);
    if (error) throw error;
    return (data ?? []) as FilaEstado[];
  };
  const leerAbierto = async (): Promise<Intento | null> => {
    const { data, error } = await db.from('examenes_intentos').select('*').eq('usuario', user.id).is('fin', null).maybeSingle();
    if (error) throw error;
    return (data as Intento | null) ?? null;
  };
  const leerIntento = async (id: unknown): Promise<Intento | null> => {
    if (typeof id !== 'string') return null;
    const { data, error } = await db.from('examenes_intentos').select('*').eq('id', id).eq('usuario', user.id).maybeSingle();
    if (error) throw error;
    return (data as Intento | null) ?? null;
  };

  /** Corrige un intento abierto y actualiza el estado del examen. Devuelve el resultado con la revisión. */
  const finalizar = async (i: Intento, porTiempo: boolean) => {
    const ex = examenPorId(i.examen_id)!;
    const filas = await leerEstados();
    const fila = filas.find((f) => f.examen_id === i.examen_id);
    const previo: EstadoGuardado = {
      mejor: Number(fila?.mejor ?? 0),
      aprobado: !!fila?.aprobado,
      fecha: fila?.fecha ?? null,
      puntos: fila?.puntos ?? 0,
      hist: fila?.hist ?? [],
    };
    const ahora = new Date();
    const { cierre, estado } = cerrarIntento(ex, i.preguntas, i.respuestas, previo, ahora, diaArgentina(ahora));
    const { data: cerrado, error } = await db
      .from('examenes_intentos')
      .update({ fin: ahora.toISOString(), porcentaje: +cierre.pct.toFixed(3), aprobado: cierre.aprobado, por_tiempo: porTiempo })
      .eq('id', i.id)
      .is('fin', null)
      .select('id');
    if (error) throw error;
    // Si otro pedido ya lo cerró, no se vuelve a sumar.
    if (cerrado?.length) {
      const { error: e2 } = await db
        .from('examenes_estado')
        .upsert({ usuario: user.id, examen_id: i.examen_id, mejor: estado.mejor, aprobado: estado.aprobado, fecha: estado.fecha, puntos: estado.puntos, hist: estado.hist });
      if (e2) throw e2;
      if (i.examen_id === 'final' && cierre.aprobado) {
        await db.from('constancias').upsert({ usuario: user.id, porcentaje: estado.mejor, fecha: estado.fecha ?? diaArgentina(ahora) });
      }
    }
    return {
      resultado: {
        examen: i.examen_id,
        ...cierre,
        porTiempo,
        revision: i.preguntas.map((q, k) => ({ mod: q.mod, p: q.p, o: q.o, r: q.r, e: q.e, resp: i.respuestas[k] ?? null })),
      },
      estado: { ...estado, examen: i.examen_id },
    };
  };

  try {
    switch (cuerpo.accion) {
      case 'estado': {
        const filas = await leerEstados();
        const hoy = diaArgentina();
        const examenes = Object.fromEntries(
          filas.map((f) => [
            f.examen_id,
            { mejor: Number(f.mejor), aprobado: f.aprobado, fecha: f.fecha, puntos: f.puntos, intentosHoy: f.dia === hoy ? f.intentos : 0 },
          ]),
        );
        const abierto = await leerAbierto();
        return json({ examenes, abierto: abierto ? publico(abierto) : null });
      }

      case 'iniciar': {
        const ex = examenPorId(cuerpo.examen);
        if (!ex) return json({ error: 'examen' }, 400);
        let abierto = await leerAbierto();
        if (abierto && vencido(abierto.vence, new Date(), 0)) {
          await finalizar(abierto, true);
          abierto = null;
        }
        if (abierto) return json({ intento: publico(abierto), retomado: true });

        const pro = ex.pro ? await esPro(user.id).catch(() => false) : false;
        if (ex.pro && !pro) return json({ error: 'pro' }, 403);
        const filas = await leerEstados();
        const aprobadoExamen = (id: string) => !!filas.find((f) => f.examen_id === id)?.aprobado;
        const faltanExamenes = (ex.pre ?? []).filter((id) => !aprobadoExamen(id));
        if (faltanExamenes.length) return json({ error: 'requisitos', examenes: faltanExamenes }, 409);
        const aprobados = new Set(Array.isArray(cuerpo.aprobados) ? cuerpo.aprobados.filter((x) => typeof x === 'string') : []);
        const faltanModulos = modulosDelExamen(ex, MODULOS, pro).filter((m) => !aprobados.has(m.id)).map((m) => m.id);
        if (faltanModulos.length) return json({ error: 'requisitos', modulos: faltanModulos }, 409);

        const { data: cuenta, error: errorCuenta } = await db.rpc('examen_contar_intento', { p_usuario: user.id, p_examen: ex.id, p_max: INTENTOS_DIA });
        if (errorCuenta) throw errorCuenta;
        if (cuenta === -1) return json({ error: 'agotado' }, 409);

        const vistas = new Set(filas.find((f) => f.examen_id === ex.id)?.vistas ?? []);
        const preguntas = sortearExamen(poolDelExamen(ex, MODULOS, pro), ex.n, vistas);
        const inicio = new Date();
        const vence = new Date(inicio.getTime() + minutosExamen(preguntas.length) * 60_000);
        const { data: nuevo, error } = await db
          .from('examenes_intentos')
          .insert({ usuario: user.id, examen_id: ex.id, inicio: inicio.toISOString(), vence: vence.toISOString(), preguntas, respuestas: [] })
          .select('*')
          .single();
        if (error) {
          // Dos pedidos a la vez: gana el primero y este devuelve ese intento.
          const otro = await leerAbierto();
          if (otro) return json({ intento: publico(otro), retomado: true });
          throw error;
        }
        await db.from('examenes_estado').update({ vistas: preguntas.map((q) => q.p) }).eq('usuario', user.id).eq('examen_id', ex.id);
        return json({ intento: publico(nuevo as Intento), retomado: false });
      }

      case 'responder': {
        const i = await leerIntento(cuerpo.intento);
        if (!i || i.fin) return json({ error: 'intento' }, 404);
        if (vencido(i.vence)) return json(await finalizar(i, true));
        if (cuerpo.indice !== i.respuestas.length || !respuestaValida(cuerpo.opcion)) return json({ error: 'respuesta' }, 400);
        const respuestas = [...i.respuestas, cuerpo.opcion as number];
        const { error } = await db.from('examenes_intentos').update({ respuestas }).eq('id', i.id).is('fin', null);
        if (error) throw error;
        if (respuestas.length === i.preguntas.length) return json(await finalizar({ ...i, respuestas }, false));
        return json({ respondidas: respuestas.length });
      }

      case 'finalizar': {
        const i = await leerIntento(cuerpo.intento);
        if (!i || i.fin) return json({ error: 'intento' }, 404);
        return json(await finalizar(i, vencido(i.vence, new Date(), 0)));
      }

      case 'abandonar': {
        const i = await leerIntento(cuerpo.intento);
        if (!i || i.fin) return json({ error: 'intento' }, 404);
        const { error } = await db.from('examenes_intentos').update({ fin: new Date().toISOString(), abandonado: true }).eq('id', i.id).is('fin', null);
        if (error) throw error;
        return json({ ok: true });
      }

      case 'borrar': {
        for (const tabla of ['examenes_intentos', 'examenes_estado', 'constancias']) {
          const { error } = await db.from(tabla).delete().eq('usuario', user.id);
          if (error) throw error;
        }
        return json({ ok: true });
      }

      default:
        return json({ error: 'accion', acciones: ['estado', 'iniciar', 'responder', 'finalizar', 'abandonar', 'borrar'], examenes: EXAMENES.length }, 400);
    }
  } catch (e) {
    console.error('examenes', e instanceof Error ? e.message : JSON.stringify(e));
    return json({ error: 'servidor' }, 500);
  }
});
