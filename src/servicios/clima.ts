import type { SupabaseClient } from '@supabase/supabase-js';

import { coordenadasClima, urlOpenMeteo } from '../../supabase/functions/_shared/clima';

import { supabase } from './supabase';

export { URL_OPEN_METEO } from '../../supabase/functions/_shared/clima';

/**
 * Clima. La app depende de la interfaz ProveedorClima; el proveedor es Open-Meteo (D-51). Su plan gratis es solo
 * para uso no comercial y Brotivo tiene suscripción y anuncios, así que el pronóstico se pide por la Edge Function
 * `clima`, que usa la clave del plan comercial (nunca en la app). Los datos llevan el crédito «Open-Meteo.com»
 * junto a donde se muestran (licencia CC BY 4.0).
 */

export type DiaPronostico = {
  /** AAAA-MM-DD */
  fecha: string;
  max: number;
  min: number;
  /** Probabilidad de lluvia, 0 a 100. */
  lluvia: number;
  codigo: number;
};

export type Clima = {
  hoy: { t: number; min: number; max: number; lluvia: number; viento: number; codigo: number };
  /** Próximos días, empezando por mañana. */
  dias: DiaPronostico[];
  /** Momento de la consulta (ISO). */
  consultado: string;
};

export interface ProveedorClima {
  pronostico(lat: number, lon: number): Promise<Clima>;
}

/** Descripción del código del tiempo (WMO) con las palabras del prototipo; ver DECISIONS D-19. */
export type DescripcionClima = 'soleado' | 'parcial' | 'nublado' | 'niebla' | 'lluvia' | 'nieve' | 'tormenta';

export function descripcionClima(codigo: number): DescripcionClima {
  if (codigo <= 1) return 'soleado';
  if (codigo === 2) return 'parcial';
  if (codigo === 3) return 'nublado';
  if (codigo === 45 || codigo === 48) return 'niebla';
  if ((codigo >= 71 && codigo <= 77) || codigo === 85 || codigo === 86) return 'nieve';
  if (codigo >= 95) return 'tormenta';
  return 'lluvia';
}

type RespuestaOpenMeteo = {
  current: { time: string; temperature_2m: number; weather_code: number; wind_speed_10m: number };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: (number | null)[];
  };
};

/** Convierte la respuesta de Open-Meteo al formato de la app (redondeado como el prototipo). */
export function desdeOpenMeteo(r: RespuestaOpenMeteo, ahora: Date = new Date()): Clima {
  const d = r.daily;
  const dia = (i: number): DiaPronostico => ({
    fecha: d.time[i]!,
    max: Math.round(d.temperature_2m_max[i]!),
    min: Math.round(d.temperature_2m_min[i]!),
    lluvia: Math.round(d.precipitation_probability_max[i] ?? 0),
    codigo: d.weather_code[i]!,
  });
  const hoy = dia(0);
  return {
    hoy: {
      t: Math.round(r.current.temperature_2m),
      min: hoy.min,
      max: hoy.max,
      lluvia: hoy.lluvia,
      viento: Math.round(r.current.wind_speed_10m),
      codigo: r.current.weather_code,
    },
    dias: d.time.slice(1, 5).map((_, i) => dia(i + 1)),
    consultado: ahora.toISOString(),
  };
}

/**
 * Open-Meteo directo, con el plan gratis (no comercial). Solo sin servidor (desarrollo, D-09) o mientras el
 * servidor no tenga la clave del plan comercial (ver `climaDelServidor`).
 */
export const openMeteo: ProveedorClima = {
  async pronostico(lat, lon) {
    const c = coordenadasClima(lat, lon);
    if (!c) throw new Error('Coordenadas inválidas');
    const res = await fetch(urlOpenMeteo(c));
    if (!res.ok) throw new Error(`Open-Meteo respondió ${res.status}`);
    return desdeOpenMeteo((await res.json()) as RespuestaOpenMeteo);
  },
};

type ContextoError = { status?: number; json?: () => Promise<unknown> };

/** El servidor todavía no da el clima comercial: falta la clave (503 `sin_clave`) o la función no está publicada (404). */
async function sinClimaComercial(error: unknown): Promise<boolean> {
  const contexto = (error as { context?: ContextoError } | null)?.context;
  if (contexto?.status === 404) return true;
  if (contexto?.status !== 503) return false;
  try {
    return ((await contexto.json?.()) as { error?: string } | undefined)?.error === 'sin_clave';
  } catch {
    return false;
  }
}

/**
 * Pronóstico por la Edge Function `clima` (D-51), con las coordenadas redondeadas a cerca de 1 km. Si el servidor
 * todavía no tiene la clave del plan comercial, se pide directo al plan gratis (sirve para probar, no para
 * publicar). Cualquier otra falla se informa: la app sigue con el último pronóstico guardado.
 */
export function climaDelServidor(cliente: SupabaseClient, directo: ProveedorClima = openMeteo): ProveedorClima {
  return {
    async pronostico(lat, lon) {
      const c = coordenadasClima(lat, lon);
      if (!c) throw new Error('Coordenadas inválidas');
      const { data, error } = await cliente.functions.invoke<RespuestaOpenMeteo>('clima', { body: c });
      if (!error && data?.current && data.daily) return desdeOpenMeteo(data);
      if (error && (await sinClimaComercial(error))) return directo.pronostico(c.lat, c.lon);
      throw new Error('El servidor del clima no respondió');
    },
  };
}

/** El proveedor de la app: el servidor si la app tiene uno (D-51); si no, Open-Meteo directo (D-09). */
export const proveedorClima = (cliente: SupabaseClient | null = supabase): ProveedorClima => (cliente ? climaDelServidor(cliente) : openMeteo);

/** Ubicación por defecto si no hay permiso de ubicación (D-19). */
export const UBICACION_POR_DEFECTO = { lat: -34.61, lon: -58.38, ciudad: 'Buenos Aires' };

/** Probabilidad de lluvia de mañana: la usan las tareas de drenaje. */
export const lluviaManana = (c: Clima | null): number | null => c?.dias[0]?.lluvia ?? null;
