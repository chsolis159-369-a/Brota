import type { SupabaseClient } from '@supabase/supabase-js';

import type { IdExamen, PreguntaPublica, ResultadoExamen } from '../../supabase/functions/_shared/examenes';
import { asegurarSesion, supabase } from './supabase';

/**
 * Exámenes en el servidor (H4), con la Edge Function `examenes`. El teléfono nunca tiene las respuestas
 * correctas antes de mandar las suyas: el servidor sortea, cuenta los intentos, vence y corrige.
 */

export type MotivoErrorExamen = 'sin_conexion' | 'agotado' | 'requisitos' | 'pro' | 'intento';

export class ErrorExamen extends Error {
  constructor(readonly motivo: MotivoErrorExamen) {
    super(motivo);
  }
}

export type IntentoExamen = {
  id: string;
  examen: IdExamen;
  preguntas: PreguntaPublica[];
  /** Preguntas ya respondidas (al retomar, se sigue desde ahí). */
  respondidas: number;
  inicio: string;
  vence: string;
  /** Hora del servidor al responder: corrige el reloj del teléfono. */
  ahora: string;
};

export type RevisionPregunta = { mod: string; p: string; o: string[]; r: number; e: string; resp: number | null };

export type ResultadoServidor = ResultadoExamen & {
  examen: IdExamen;
  pts: number;
  flojos: string[];
  porTiempo: boolean;
  revision: RevisionPregunta[];
};

export type EstadoServidor = { mejor: number; aprobado: boolean; fecha: string | null; puntos: number; intentosHoy: number };

/** Hay exámenes si la app tiene servidor configurado. */
export const hayExamenes = (cliente: SupabaseClient | null = supabase): boolean => cliente !== null;

type ContextoError = { status?: number; json?: () => Promise<unknown> };

async function llamar<T>(cuerpo: Record<string, unknown>, cliente: SupabaseClient | null): Promise<T> {
  if (!cliente) throw new ErrorExamen('sin_conexion');
  try {
    await asegurarSesion(cliente);
  } catch {
    throw new ErrorExamen('sin_conexion');
  }
  const { data, error } = await cliente.functions.invoke<T>('examenes', { body: cuerpo });
  if (error) {
    const contexto = (error as { context?: ContextoError }).context;
    let codigo: string | undefined;
    try {
      codigo = ((await contexto?.json?.()) as { error?: string } | undefined)?.error;
    } catch {
      codigo = undefined;
    }
    if (codigo === 'agotado' || codigo === 'requisitos' || codigo === 'pro' || codigo === 'intento') throw new ErrorExamen(codigo);
    throw new ErrorExamen('sin_conexion');
  }
  if (!data) throw new ErrorExamen('sin_conexion');
  return data;
}

export const estadoExamenes = (cliente: SupabaseClient | null = supabase) =>
  llamar<{ examenes: Record<string, EstadoServidor>; abierto: IntentoExamen | null }>({ accion: 'estado' }, cliente);

/** Empieza un examen (o devuelve el que estaba abierto). `aprobados`: módulos aprobados en el teléfono. */
export const iniciarExamen = (examen: IdExamen, aprobados: string[], cliente: SupabaseClient | null = supabase) =>
  llamar<{ intento: IntentoExamen; retomado: boolean }>({ accion: 'iniciar', examen, aprobados }, cliente);

/** Guarda la respuesta de la pregunta `indice` (−1 = "No lo sé"). Si era la última o ya venció, trae el resultado. */
export const responderExamen = (intento: string, indice: number, opcion: number, cliente: SupabaseClient | null = supabase) =>
  llamar<{ respondidas?: number; resultado?: ResultadoServidor; estado?: EstadoServidor & { examen: IdExamen } }>(
    { accion: 'responder', intento, indice, opcion },
    cliente,
  );

export const finalizarExamen = (intento: string, cliente: SupabaseClient | null = supabase) =>
  llamar<{ resultado: ResultadoServidor; estado: EstadoServidor & { examen: IdExamen } }>({ accion: 'finalizar', intento }, cliente);

export const abandonarExamen = (intento: string, cliente: SupabaseClient | null = supabase) =>
  llamar<{ ok: true }>({ accion: 'abandonar', intento }, cliente);

/** Borra los exámenes del usuario en el servidor ("Borrar mi cuenta y todos los datos"). */
export const borrarExamenes = (cliente: SupabaseClient | null = supabase) => llamar<{ ok: true }>({ accion: 'borrar' }, cliente);
