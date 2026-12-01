/**
 * Anuncio por foto en el Agente (D-48): lógica pura, sin React ni IO. Decide qué pasa con una foto en el plan
 * Gratis antes de mandarla al guía, con el uso de hoy que devuelve el servidor (`accion: "uso"`).
 */
import type { Plan } from './dominio';

/** Uso del guía hoy (el mismo tipo que devuelve la Edge Function `agente`). */
export type UsoHoy = {
  pro: boolean;
  preguntas: { usadas: number; limite: number; extra: number };
  fotos: { usadas: number; limite: number };
  anuncios: { vistos: number; tope: number };
};

/**
 * - `enviar`: se manda la foto sin anuncio (Pro, o la bandera apagada).
 * - `negativa`: es una consulta de dosis, consumo o venta: se responde como siempre, sin anuncio.
 * - `sin_conexion`: no se pudo saber el uso de hoy; se avisa, sin anuncio.
 * - `limite_preguntas` y `limite_fotos`: no quedan preguntas o fotos hoy; se avisa, sin anuncio.
 * - `anuncio`: la foto queda pendiente hasta ver un anuncio corto.
 */
export type DecisionFoto = 'enviar' | 'negativa' | 'sin_conexion' | 'limite_preguntas' | 'limite_fotos' | 'anuncio';

export function decidirFoto(e: { plan: Plan; anuncioPorFoto: boolean; prohibida: boolean; uso: UsoHoy | 'sin_conexion' }): DecisionFoto {
  if (e.prohibida) return 'negativa';
  if (e.plan === 'pro' || !e.anuncioPorFoto) return 'enviar';
  if (e.uso === 'sin_conexion') return 'sin_conexion';
  // El servidor confirma Pro (por ejemplo, si el teléfono todavía no se enteró de la compra): sin anuncio.
  if (e.uso.pro) return 'enviar';
  // La foto cuenta como una pregunta del día (D-48).
  if (e.uso.preguntas.usadas >= e.uso.preguntas.limite + e.uso.preguntas.extra) return 'limite_preguntas';
  if (e.uso.fotos.usadas >= e.uso.fotos.limite) return 'limite_fotos';
  return 'anuncio';
}

/** Resultado del anuncio de una foto pendiente. */
export type ResultadoAnuncioFoto = 'recompensa' | 'cerrado' | 'error';

/**
 * Qué se hace con la foto pendiente después del anuncio: visto completo, se manda; cerrado antes del final, sigue
 * pendiente (sin volver a sacarla); sin anuncio disponible (error o sin inventario), se manda igual con un aviso:
 * nunca se traba por falta de anuncios.
 */
export function trasAnuncioFoto(r: ResultadoAnuncioFoto): 'enviar' | 'pendiente' | 'enviar_sin_anuncio' {
  if (r === 'recompensa') return 'enviar';
  if (r === 'cerrado') return 'pendiente';
  return 'enviar_sin_anuncio';
}
