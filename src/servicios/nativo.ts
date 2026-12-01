import { Platform } from 'react-native';

import { opcionesDePedido, prepararAnuncios } from './admob';

/**
 * Anuncios nativos (D-50): una tarjeta marcada «Anuncio» en Hoy, Aprender, las lecciones y el glosario, solo en
 * Gratis. Sin el bloque real (o en desarrollo), el de prueba de Google.
 */
const PRUEBA = { android: 'ca-app-pub-3940256099942544/2247696110', ios: 'ca-app-pub-3940256099942544/3986624511' };

export function bloqueNativo(): string {
  const ios = Platform.OS === 'ios';
  const real = ios ? process.env.EXPO_PUBLIC_ADMOB_NATIVO_IOS : process.env.EXPO_PUBLIC_ADMOB_NATIVO_ANDROID;
  if (__DEV__ || !real) return ios ? PRUEBA.ios : PRUEBA.android;
  return real;
}

export type AnuncioNativoCargado = import('react-native-google-mobile-ads').NativeAd;

/** Carga un anuncio nativo. null si no hay (sin conexión, sin inventario, sin consentimiento o sin módulo). */
export async function cargarNativo(): Promise<AnuncioNativoCargado | null> {
  const listo = await prepararAnuncios();
  if (!listo?.puedePedir) return null;
  try {
    return await listo.ads.NativeAd.createForAdRequest(bloqueNativo(), opcionesDePedido());
  } catch {
    return null;
  }
}
