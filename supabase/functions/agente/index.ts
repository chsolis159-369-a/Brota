/**
 * Edge Function `agente`: el guía de cultivo de Brotivo con Claude.
 * - Exige una sesión de Supabase (anónima o con cuenta).
 * - Rechaza sin llamar al modelo las consultas de dosis, consumo o venta.
 * - Limita las preguntas y las fotos por usuario y por día (tabla agente_uso, D-27 y D-30).
 * - Analiza una foto de la planta, una hoja, una plaga o un insecto (D-30).
 * - Reconoce con fotos y preguntas (D-31): responde con salida estructurada (texto, candidatos con su
 *   confianza, una pregunta con opciones, foto puntual, derivar). Si está KINDWISE_API_KEY, antes consulta
 *   el servicio plant.id con la foto y le pasa el resultado al modelo como un dato más.
 * - Anuncios con recompensa (D-38): `{ accion: "anuncio" }` suma preguntas para hoy, con tope diario.
 * - Reportes (D-46): `{ accion: "reportar", texto, motivo, comentario, idioma }` guarda el reporte de una
 *   respuesta del guía en reportes_ia (lo pide Google Play), con un tope por usuario cada 24 horas.
 * - Uso de hoy (D-48): `{ accion: "uso" }` devuelve si es Pro, las preguntas y las fotos usadas con sus límites y
 *   los anuncios vistos con su tope (la app decide con eso si pide un anuncio antes de mandar una foto).
 * - plant.id solo en Pro (D-48, `KINDWISE_EN_GRATIS`); el límite de fotos es por plan.
 * - Límite diario y memoria según el plan (D-34): Pro (entitlement `pro` de RevenueCat, H5) usa el historial
 *   de los cultivos y 30 preguntas por día; Gratis, los datos básicos y 6 preguntas por día.
 * Secretos (nunca en la app): ANTHROPIC_API_KEY, ANTHROPIC_MODEL (opcional), REVENUECAT_SECRET_KEY (H5),
 * KINDWISE_API_KEY (opcional, D-31).
 * Supabase inyecta SUPABASE_URL, SUPABASE_ANON_KEY y SUPABASE_SERVICE_ROLE_KEY.
 */
import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';

import {
  ESQUEMA_RESPUESTA,
  ANUNCIOS_POR_DIA,
  LIMITE_DIARIO,
  PREGUNTAS_POR_ANUNCIO,
  armarUso,
  esPedidoDeAnuncio,
  esPedidoDeReporte,
  esPedidoDeUso,
  LIMITE_FOTOS_DIARIO,
  MAX_REPORTES_DIA,
  MODELO_POR_DEFECTO,
  NEGATIVA,
  SISTEMA,
  armarMensajes,
  candidatosDelServicio,
  esConsultaProhibida,
  motivoDeErrorIA,
  pedidoPlantId,
  respuestaDelModelo,
  validarPedido,
  usaServicioDeReconocimiento,
  validarReporte,
  type CandidatoServicio,
  type Foto,
} from '../_shared/agente.ts';
import { diaArgentina } from '../_shared/examenes.ts';
import { esPro } from '../_shared/revenuecat.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// El SDK reintenta solo los errores transitorios (429, 5xx y de conexión).
const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY'), timeout: 30_000, maxRetries: 2 });
const MODELO = Deno.env.get('ANTHROPIC_MODEL') || MODELO_POR_DEFECTO;


/**
 * Servicio especializado de reconocimiento (plant.id de Kindwise), opcional: sin la clave, o si falla o
 * tarda más de 10 s, el modelo reconoce solo con la foto. Cada llamada consume créditos de Kindwise.
 */
async function reconocerConServicio(foto: Foto): Promise<CandidatoServicio[]> {
  const clave = Deno.env.get('KINDWISE_API_KEY');
  if (!clave) return [];
  try {
    const { url, cuerpo } = pedidoPlantId(foto);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Api-Key': clave, 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error('plant.id', res.status);
      return [];
    }
    return candidatosDelServicio(await res.json());
  } catch (e) {
    console.error('plant.id', e instanceof Error ? e.message : e);
    return [];
  }
}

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

  let cuerpo: unknown;
  try {
    cuerpo = await req.json();
  } catch {
    return json({ error: 'pedido_invalido' }, 400);
  }
  // Anuncio con recompensa visto (D-38): suma preguntas para hoy, con un tope de anuncios por día.
  // En Pro no hay anuncios. Sin la verificación del lado del servidor de AdMob (pendiente para la cuenta
  // real), un cliente modificado podría pedirlo sin ver el anuncio: el tope diario acota ese abuso.
  if (esPedidoDeAnuncio(cuerpo)) {
    if (await esPro(user.id).catch(() => false)) return json({ error: 'pro' }, 400);
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: anuncios, error: errorAnuncio } = await admin.rpc('agente_sumar_anuncio', {
      p_usuario: user.id,
      p_extra: PREGUNTAS_POR_ANUNCIO,
      p_max_anuncios: ANUNCIOS_POR_DIA,
    });
    if (errorAnuncio) {
      console.error('agente_sumar_anuncio', errorAnuncio.message);
      return json({ error: 'servidor' }, 500);
    }
    if (anuncios === -1) return json({ error: 'tope_anuncios' }, 429);
    return json({ extra: PREGUNTAS_POR_ANUNCIO, restantes: Math.max(0, ANUNCIOS_POR_DIA - Number(anuncios)) });
  }

  // Uso de hoy (D-48): para decidir en la app si una foto en Gratis pide antes un anuncio. Solo lee.
  if (esPedidoDeUso(cuerpo)) {
    const pro = await esPro(user.id).catch(() => false);
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: fila, error: errorUso } = await admin
      .from('agente_uso')
      .select('preguntas, fotos, extra, anuncios')
      .eq('usuario', user.id)
      .eq('dia', diaArgentina())
      .maybeSingle();
    if (errorUso) {
      console.error('agente_uso', errorUso.message);
      return json({ error: 'servidor' }, 500);
    }
    return json(armarUso(fila, pro));
  }

  // Reporte de una respuesta del guía (D-46): lo guarda solo el servidor, con un tope cada 24 horas.
  if (esPedidoDeReporte(cuerpo)) {
    const r = validarReporte(cuerpo);
    if (!r.ok) return json({ error: r.error }, 400);
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const desde = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: errorCuenta } = await admin
      .from('reportes_ia')
      .select('id', { count: 'exact', head: true })
      .eq('usuario', user.id)
      .gte('creado', desde);
    if (errorCuenta) {
      console.error('reportes_ia', errorCuenta.message);
      return json({ error: 'servidor' }, 500);
    }
    if ((count ?? 0) >= MAX_REPORTES_DIA) return json({ error: 'tope_reportes' }, 429);
    const { error: errorReporte } = await admin.from('reportes_ia').insert({ usuario: user.id, ...r.reporte });
    if (errorReporte) {
      console.error('reportes_ia', errorReporte.message);
      return json({ error: 'servidor' }, 500);
    }
    return json({ ok: true });
  }

  const v = validarPedido(cuerpo);
  if (!v.ok) return json({ error: v.error }, 400);

  if (esConsultaProhibida(v.pedido.pregunta)) return json({ texto: NEGATIVA });

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const conFoto = v.pedido.foto !== null;
  // El plan lo decide el servidor (RevenueCat): define el límite diario y la memoria del agente (D-34).
  const pro = await esPro(user.id).catch(() => false);
  const { data: uso, error: errorUso } = await admin.rpc('agente_consumir', {
    p_usuario: user.id,
    p_limite: pro ? LIMITE_DIARIO.pro : LIMITE_DIARIO.gratis,
    p_foto: conFoto,
    p_limite_fotos: pro ? LIMITE_FOTOS_DIARIO.pro : LIMITE_FOTOS_DIARIO.gratis,
  });
  if (errorUso) {
    console.error('agente_consumir', errorUso.message);
    return json({ error: 'servidor' }, 500);
  }
  if (uso === 'limite' || uso === 'limite_fotos') return json({ error: uso }, 429);
  if (uso !== 'ok') {
    console.error('agente_consumir', uso);
    return json({ error: 'servidor' }, 500);
  }

  // plant.id solo si el servidor confirmó Pro (D-48): cada consulta consume créditos de Kindwise.
  const servicio = v.pedido.foto && usaServicioDeReconocimiento(pro) ? await reconocerConServicio(v.pedido.foto) : [];

  try {
    const respuesta = await anthropic.beta.messages.create({
      model: MODELO,
      // Respuestas breves por diseño (unas 120 palabras) más los candidatos; con margen para el razonamiento.
      max_tokens: 2048,
      // Con foto, un poco más de esfuerzo: así revisa la imagen con detalle antes de responder.
      // Salida estructurada (D-31): el texto y el reconocimiento en un JSON con el esquema fijo.
      output_config: { effort: conFoto ? 'medium' : 'low', format: { type: 'json_schema', schema: ESQUEMA_RESPUESTA } },
      // Si el modelo rechaza por una regla de seguridad, el servidor reintenta con otro modelo.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: SISTEMA, cache_control: { type: 'ephemeral' } }],
      messages: armarMensajes(v.pedido, pro, servicio),
    });
    const { texto, reconocimiento } = respuestaDelModelo(respuesta, v.pedido.preguntasHechas);
    return json({ texto, reconocimiento, pro });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'ocupado' }, 503);
    if (e instanceof Anthropic.APIError) {
      console.error('Anthropic', e.status, e.message);
      return json({ error: 'ia', motivo: motivoDeErrorIA(e.status, e.message) }, 502);
    }
    console.error(e);
    return json({ error: 'servidor' }, 500);
  }
});
