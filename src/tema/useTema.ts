import { useColorScheme, type ViewStyle } from 'react-native';

import { claro, oscuro, type Colores } from './colores';
import { TRAZO } from './medidas';

export { ESPACIO, MEDIDAS, RADIO, TRAZO } from './medidas';

export type Tema = { modo: 'claro' | 'oscuro'; c: Colores };

/** Tema según el modo del sistema (o el elegido en Configuración, que lo aplica con Appearance). */
export function useTema(): Tema {
  const esquema = useColorScheme();
  return esquema === 'dark' ? { modo: 'oscuro', c: oscuro } : { modo: 'claro', c: claro };
}

/** Tono de una superficie: tarjeta elevada (por defecto), tarjeta base o tarjeta alta (chip suave). */
export type TonoSuperficie = 'elevada' | 'base' | 'alta';

/**
 * Superficie de tarjeta (D-41 y D-42): la profundidad sale del tono de la superficie, una sombra suave y un
 * borde sutil de 1 px en `border` (sistema "Verde Noche" de Stitch), en claro y en oscuro.
 */
export function superficie(c: Colores, tono: TonoSuperficie = 'elevada'): ViewStyle {
  const fondo = tono === 'base' ? c.surfaceAlt : tono === 'alta' ? c.accentSoft : c.surface;
  return { backgroundColor: fondo, boxShadow: c.sombra, borderWidth: TRAZO.fino, borderColor: c.border };
}

/** Degradé de dos colores (estilo `backgroundImage` de React Native). */
export const degrade = (desde: string, hasta: string, angulo = 135) => `linear-gradient(${angulo}deg, ${desde} 0%, ${hasta} 100%)`;

/** Degradé diagonal del bloque destacado, de tres paradas. */
export const degradeHero = (c: Colores) => `linear-gradient(135deg, ${c.heroDesde} 0%, ${c.heroMedio} 55%, ${c.heroHasta} 100%)`;
