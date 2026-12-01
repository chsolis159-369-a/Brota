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

/* ---------- Intersticial al terminar un test de módulo y nativos (D-50) ---------- */

/** Topes del intersticial: uno cada 2 tests terminados, 5 minutos entre uno y otro, 4 por día. */
export const INTERSTICIAL = { cadaTests: 2, minutosEntre: 5, maxPorDia: 4, minutosTrasOtroAnuncio: 2 } as const;

/** Lo que se recuerda para decidir el próximo intersticial (se guarda en el teléfono). */
export type EstadoAnuncios = {
  /** Tests de módulo terminados desde el último intersticial. */
  testsDesdeUltimo: number;
  /** Cuándo se mostró el último intersticial (ms). */
  ultimoIntersticial: number | null;
  /** Día (AAAA-MM-DD) de `mostradosHoy`. */
  dia: string;
  mostradosHoy: number;
  /** Cuándo se mostró el último anuncio de cualquier tipo (ms). */
  ultimoAnuncio: number | null;
};

export const ESTADO_ANUNCIOS_INICIAL: EstadoAnuncios = { testsDesdeUltimo: 0, ultimoIntersticial: null, dia: '', mostradosHoy: 0, ultimoAnuncio: null };

const MINUTO = 60_000;

/** Suma un test terminado (lo cuenta aunque no se muestre anuncio). */
export const conTestTerminado = (e: EstadoAnuncios): EstadoAnuncios => ({ ...e, testsDesdeUltimo: e.testsDesdeUltimo + 1 });

/**
 * ¿Se puede mostrar el intersticial al terminar este test? (después de sumarlo con `conTestTerminado`). Como mucho
 * uno cada 2 tests terminados, con al menos 5 minutos entre uno y otro, hasta 4 por día, nunca justo después de
 * otro anuncio (2 minutos) y nunca el primer día de uso.
 */
export function puedeMostrarIntersticial(e: EstadoAnuncios, ahora: number, hoy: string, primerDia: boolean): boolean {
  if (primerDia) return false;
  if (e.testsDesdeUltimo < INTERSTICIAL.cadaTests) return false;
  if ((e.dia === hoy ? e.mostradosHoy : 0) >= INTERSTICIAL.maxPorDia) return false;
  if (e.ultimoIntersticial !== null && ahora - e.ultimoIntersticial < INTERSTICIAL.minutosEntre * MINUTO) return false;
  if (e.ultimoAnuncio !== null && ahora - e.ultimoAnuncio < INTERSTICIAL.minutosTrasOtroAnuncio * MINUTO) return false;
  return true;
}

/** Después de mostrar un intersticial: vuelve a contar los tests y suma uno al día. */
export const conIntersticial = (e: EstadoAnuncios, ahora: number, hoy: string): EstadoAnuncios => ({
  testsDesdeUltimo: 0,
  ultimoIntersticial: ahora,
  dia: hoy,
  mostradosHoy: (e.dia === hoy ? e.mostradosHoy : 0) + 1,
  ultimoAnuncio: ahora,
});

/** Después de mostrar otro anuncio (con recompensa): cuenta para «nunca justo después de otro anuncio». */
export const conOtroAnuncio = (e: EstadoAnuncios, ahora: number): EstadoAnuncios => ({ ...e, ultimoAnuncio: ahora });

/** Tarjetas de anuncio nativo: en Gratis, con los anuncios prendidos y nunca el primer día de uso. */
export const puedeMostrarNativo = (e: { plan: Plan; activos: boolean; primerDia: boolean }): boolean => e.plan === 'gratis' && e.activos && !e.primerDia;
