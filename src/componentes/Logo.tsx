import { Image } from 'expo-image';

import { MEDIDAS } from '@/tema/medidas';

/** Imagen generada por tools/marca/generar-marca.js (512 px, con las esquinas del ícono). */
const LOGO = require('../../assets/images/logo.png');

/**
 * Logo de Brotivo (D-28): la plántula de cannabis saliendo de la tierra, con acabado realista, igual que el
 * ícono de la app. Decorativo: el nombre "BROTIVO" lo acompaña como texto.
 */
/** Radio del logo respecto de su tamaño (las esquinas del ícono de la app). */
export const PROPORCION_RADIO_LOGO = 0.225;

export function Logo({ tamano = MEDIDAS.logo }: { tamano?: number }) {
  return (
    <Image
      source={LOGO}
      style={{ width: tamano, height: tamano, borderRadius: tamano * PROPORCION_RADIO_LOGO }}
      contentFit="cover"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
