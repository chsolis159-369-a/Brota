/**
 * Pronóstico de Open-Meteo (D-51), compartido entre la app y la Edge Function `clima`: las coordenadas que se
 * mandan y la dirección del pedido. Sin Deno ni React, así lo cubren las pruebas de la app.
 */

/** Decimales de las coordenadas: 2, cerca de 1 km. Alcanza para el pronóstico y no manda la ubicación exacta. */
export const DECIMALES_CLIMA = 2;

export type Coordenadas = { lat: number; lon: number };

/** Coordenadas válidas, redondeadas a `DECIMALES_CLIMA`; null si no son válidas. */
export function coordenadasClima(lat: unknown, lon: unknown): Coordenadas | null {
  if (typeof lat !== 'number' || typeof lon !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const f = 10 ** DECIMALES_CLIMA;
  // `+ 0` convierte -0 en 0.
  return { lat: Math.round(lat * f) / f + 0, lon: Math.round(lon * f) / f + 0 };
}

/** Lo que pide la app: 7 variables y 5 días, o sea una sola llamada del plan de Open-Meteo. */
const VARIABLES =
  '&current=temperature_2m,weather_code,wind_speed_10m' +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
  '&timezone=auto&forecast_days=5&wind_speed_unit=kmh';

/**
 * Dirección del pronóstico. Con la clave del plan comercial, el servidor para clientes (`customer-api`, con
 * `apikey`); sin clave, el del plan gratis, que solo permite uso no comercial.
 */
export function urlOpenMeteo(c: Coordenadas, clave?: string): string {
  const base = clave ? 'https://customer-api.open-meteo.com' : 'https://api.open-meteo.com';
  const lugar = `?latitude=${c.lat.toFixed(DECIMALES_CLIMA)}&longitude=${c.lon.toFixed(DECIMALES_CLIMA)}`;
  return `${base}/v1/forecast${lugar}${VARIABLES}${clave ? `&apikey=${encodeURIComponent(clave)}` : ''}`;
}

/** Créditos que pide la licencia CC BY 4.0 de los datos: un enlace junto a donde se muestran (D-51). */
export const URL_OPEN_METEO = 'https://open-meteo.com/';
