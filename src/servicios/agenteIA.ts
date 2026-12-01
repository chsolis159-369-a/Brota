import type { SupabaseClient } from '@supabase/supabase-js';

import type { Candidato, Certeza, CultivoContexto, Foto, MotivoReporte, Reconocimiento, Turno, UsoAgente } from '../../supabase/functions/_shared/agente';
import { asegurarSesion, supabase } from './supabase';

export type { Candidato, Certeza, CultivoContexto, Foto, MotivoReporte, Reconocimiento, Turno, UsoAgente };
export { LIMITE_FOTOS_DIARIO, MAX_PREGUNTAS_RECO, MOTIVOS_REPORTE } from '../../supabase/functions/_shared/agente';

/** Motivo por el que el Agente con IA no respondió. */
export class ErrorAgente extends Error {
  constructor(readonly motivo: 'limite' | 'limite_fotos' | 'sin_conexion' | 'tope_anuncios' | 'tope_reportes') {
    super(motivo);
  }
}

export type PedidoAgente = {
  pregunta: string;
  historial: Turno[];
  cultivos: CultivoContexto[];
  mes: number;
  foto?: Foto;
  /** Preguntas de reconocimiento que el agente ya hizo en esta ronda (D-31). */
  preguntasHechas?: number;
  /** Idioma de la app (D-36): el guía responde en ese idioma. */
  idioma?: string;
};

/** Respuesta del Agente con IA: el texto y, si reconoció algo, los candidatos y la pregunta (D-31). */
export type RespuestaIA = { texto: string; reconocimiento: Reconocimiento | null };

/** Hay Agente con IA si la app tiene servidor configurado. */
export const hayAgenteIA = (cliente: SupabaseClient | null = supabase): boolean => cliente !== null;

type ContextoError = { status?: number; json?: () => Promise<unknown> };

/** Lee el motivo de un 429: "limite_fotos" o, si no se puede leer, "limite". */
async function motivoLimite(contexto: ContextoError): Promise<'limite' | 'limite_fotos'> {
  try {
    const cuerpo = (await contexto.json?.()) as { error?: string } | undefined;
    return cuerpo?.error === 'limite_fotos' ? 'limite_fotos' : 'limite';
  } catch {
    return 'limite';
  }
}

/**
 * Pregunta al Agente con IA (Edge Function `agente`), con una foto opcional (D-30). La clave de
 * Anthropic nunca está en la app. Lanza ErrorAgente('limite' o 'limite_fotos') si se pasó un límite
 * diario y ErrorAgente('sin_conexion') ante cualquier otra falla.
 */
export async function preguntarAgenteIA(pedido: PedidoAgente, cliente: SupabaseClient | null = supabase): Promise<RespuestaIA> {
  if (!cliente) throw new ErrorAgente('sin_conexion');
  try {
    await asegurarSesion(cliente);
  } catch {
    throw new ErrorAgente('sin_conexion');
  }
  const { data, error } = await cliente.functions.invoke<{ texto?: string; reconocimiento?: Reconocimiento | null }>('agente', { body: pedido });
  if (error) {
    const contexto = (error as { context?: ContextoError }).context;
    if (contexto?.status === 429) throw new ErrorAgente(await motivoLimite(contexto));
    throw new ErrorAgente('sin_conexion');
  }
  if (!data?.texto) throw new ErrorAgente('sin_conexion');
  return { texto: data.texto, reconocimiento: data.reconocimiento ?? null };
}

/**
 * Avisa al servidor que se vio completo un anuncio con recompensa (D-38): suma preguntas para hoy. Devuelve
 * cuántas sumó y cuántos anuncios quedan hoy. Lanza ErrorAgente('tope_anuncios') si ya se vieron los del
 * día y ErrorAgente('sin_conexion') ante cualquier otra falla.
 */
export async function sumarPreguntasPorAnuncio(cliente: SupabaseClient | null = supabase): Promise<{ extra: number; restantes: number }> {
  if (!cliente) throw new ErrorAgente('sin_conexion');
  try {
    await asegurarSesion(cliente);
  } catch {
    throw new ErrorAgente('sin_conexion');
  }
  const { data, error } = await cliente.functions.invoke<{ extra?: number; restantes?: number }>('agente', { body: { accion: 'anuncio' } });
  if (error) {
    const contexto = (error as { context?: ContextoError }).context;
    if (contexto?.status === 429) throw new ErrorAgente('tope_anuncios');
    throw new ErrorAgente('sin_conexion');
  }
  if (typeof data?.extra !== 'number') throw new ErrorAgente('sin_conexion');
  return { extra: data.extra, restantes: data.restantes ?? 0 };
}

export type PedidoReporte = { texto: string; motivo: MotivoReporte; comentario: string; idioma: string };

/**
 * Reporta una respuesta del guía con IA (D-46): la guarda el servidor para revisarla. Lanza
 * ErrorAgente('tope_reportes') si se pasó el tope diario y ErrorAgente('sin_conexion') ante cualquier otra falla.
 */
export async function reportarRespuesta(reporte: PedidoReporte, cliente: SupabaseClient | null = supabase): Promise<void> {
  if (!cliente) throw new ErrorAgente('sin_conexion');
  try {
    await asegurarSesion(cliente);
  } catch {
    throw new ErrorAgente('sin_conexion');
  }
  const { data, error } = await cliente.functions.invoke<{ ok?: boolean }>('agente', { body: { accion: 'reportar', ...reporte } });
  if (error) {
    const contexto = (error as { context?: ContextoError }).context;
    if (contexto?.status === 429) throw new ErrorAgente('tope_reportes');
    throw new ErrorAgente('sin_conexion');
  }
  if (!data?.ok) throw new ErrorAgente('sin_conexion');
}

/**
 * Uso del guía hoy (D-48): si es Pro, preguntas y fotos usadas con sus límites y anuncios vistos con su tope.
 * Lanza ErrorAgente('sin_conexion') si no se puede saber.
 */
export async function consultarUso(cliente: SupabaseClient | null = supabase): Promise<UsoAgente> {
  if (!cliente) throw new ErrorAgente('sin_conexion');
  try {
    await asegurarSesion(cliente);
  } catch {
    throw new ErrorAgente('sin_conexion');
  }
  const { data, error } = await cliente.functions.invoke<UsoAgente>('agente', { body: { accion: 'uso' } });
  if (error || !data || typeof data.preguntas?.usadas !== 'number' || typeof data.fotos?.limite !== 'number') throw new ErrorAgente('sin_conexion');
  return data;
}
