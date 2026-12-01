import { Platform } from 'react-native';

import { conIntersticial, conTestTerminado, puedeMostrarIntersticial } from '@/reglas/anuncios';
import { hoyStr } from '@/reglas/fechas';

import { opcionesDePedido, prepararAnuncios } from './admob';
import { esPrimerDiaDeUso, guardarEstadoAnuncios, leerEstadoAnuncios } from './frecuenciaAnuncios';

/**
 * Intersticial al terminar un test de módulo (D-50), solo en Gratis: después de tocar «Ver mi puntaje» en la última
 * pregunta y antes del resultado, con una pausa corta (en el test se toca rápido). Es el final de un tramo de
 * contenido, donde Google Play acepta un anuncio de pantalla completa. Los topes están en src/reglas/anuncios.ts.
 * Se precarga al empezar el test; si al terminar no está listo, se sigue sin anuncio (no se hace esperar a nadie).
 */
const PRUEBA = { android: 'ca-app-pub-3940256099942544/1033173712', ios: 'ca-app-pub-3940256099942544/4411468910' };

export function bloqueIntersticial(): string {
  const ios = Platform.OS === 'ios';
  const real = ios ? process.env.EXPO_PUBLIC_ADMOB_INTERSTICIAL_IOS : process.env.EXPO_PUBLIC_ADMOB_INTERSTICIAL_ANDROID;
  if (__DEV__ || !real) return ios ? PRUEBA.ios : PRUEBA.android;
  return real;
}

/** Pausa antes de mostrarlo, para evitar toques sin querer. */
export const PAUSA_INTERSTICIAL_MS = 700;

type Intersticial = import('react-native-google-mobile-ads').InterstitialAd;
let precargado: Intersticial | null = null;

/** ¿Podría tocar un intersticial al terminar el test que empieza? (para no pedir anuncios de más). */
export function podriaTocarIntersticial(ahora: number = Date.now(), hoy: string = hoyStr()): boolean {
  return puedeMostrarIntersticial(conTestTerminado(leerEstadoAnuncios()), ahora, hoy, esPrimerDiaDeUso(hoy));
}

/** Al empezar un test de módulo: carga el intersticial si podría tocar al terminar. */
export async function precargarIntersticial(): Promise<void> {
  if (precargado || !podriaTocarIntersticial()) return;
  const listo = await prepararAnuncios();
  if (!listo?.puedePedir || precargado) return;
  try {
    const anuncio = listo.ads.InterstitialAd.createForAdRequest(bloqueIntersticial(), opcionesDePedido());
    anuncio.addAdEventListener(listo.ads.AdEventType.ERROR, () => {
      if (precargado === anuncio) precargado = null;
    });
    precargado = anuncio;
    anuncio.load();
  } catch {
    precargado = null;
  }
}

/**
 * Al terminar un test de módulo: lo cuenta y, si los topes lo permiten y el anuncio ya está cargado, lo muestra
 * después de la pausa. Resuelve cuando el anuncio se cierra (true) o enseguida si no hay (false).
 */
export async function intersticialAlTerminarTest(ahora: number = Date.now(), hoy: string = hoyStr()): Promise<boolean> {
  const estado = conTestTerminado(leerEstadoAnuncios());
  guardarEstadoAnuncios(estado);
  const anuncio = precargado;
  if (!anuncio || !anuncio.loaded || !puedeMostrarIntersticial(estado, ahora, hoy, esPrimerDiaDeUso(hoy))) return false;
  const listo = await prepararAnuncios();
  if (!listo) return false;
  precargado = null;
  await new Promise((r) => setTimeout(r, PAUSA_INTERSTICIAL_MS));
  const mostrado = await new Promise<boolean>((resolver) => {
    const bajas: (() => void)[] = [];
    const terminar = (v: boolean) => {
      bajas.forEach((b) => b());
      resolver(v);
    };
    bajas.push(
      anuncio.addAdEventListener(listo.ads.AdEventType.CLOSED, () => terminar(true)),
      anuncio.addAdEventListener(listo.ads.AdEventType.ERROR, () => terminar(false)),
    );
    anuncio.show().catch(() => terminar(false));
  });
  if (mostrado) guardarEstadoAnuncios(conIntersticial(leerEstadoAnuncios(), ahora, hoy));
  return mostrado;
}
