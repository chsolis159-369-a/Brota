import { Platform } from 'react-native';

import { opcionesDePedido, prepararAnuncios } from './admob';
import { anotarOtroAnuncio } from './frecuenciaAnuncios';

/**
 * Anuncios con recompensa de Google AdMob (D-38, D-48). Dos lugares, cada uno con su bloque: `preguntas` (sumar
 * preguntas al guía al llegar al límite) y `foto` (analizar una foto en Gratis). En desarrollo, o sin el bloque
 * real, se usan los bloques de PRUEBA de Google. Después de mostrar un anuncio se precarga el próximo, así la
 * siguiente vez aparece enseguida. Antes del primero, el consentimiento y la configuración de AdMob (D-49).
 */
export type ResultadoAnuncio = 'recompensa' | 'cerrado' | 'error';
export type LugarAnuncio = 'preguntas' | 'foto';

const PRUEBA = {
  android: 'ca-app-pub-3940256099942544/5224354917',
  ios: 'ca-app-pub-3940256099942544/1712485313',
};

/** Bloque de anuncios con recompensa de cada lugar. Las variables se escriben enteras para que Expo las incluya. */
export function bloqueDeAnuncio(lugar: LugarAnuncio = 'preguntas'): string {
  const ios = Platform.OS === 'ios';
  const real =
    lugar === 'foto'
      ? ios
        ? process.env.EXPO_PUBLIC_ADMOB_REWARDED_FOTO_IOS
        : process.env.EXPO_PUBLIC_ADMOB_REWARDED_FOTO_ANDROID
      : ios
        ? process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS
        : process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID;
  if (__DEV__ || !real) return ios ? PRUEBA.ios : PRUEBA.android;
  return real;
}

/** Tiempo máximo para que cargue el anuncio. */
const ESPERA_MS = 20_000;

type Ads = typeof import('react-native-google-mobile-ads');
type Anuncio = import('react-native-google-mobile-ads').RewardedAd;

/** El módulo de anuncios listo para pedir. null si no está (pruebas), no arrancó o no hay consentimiento. */
async function modulo(): Promise<Ads | null> {
  const listo = await prepararAnuncios();
  return listo?.puedePedir ? listo.ads : null;
}

const opciones = () => opcionesDePedido();

/** Anuncio precargado por lugar, para mostrarlo enseguida la próxima vez. */
const precargados = new Map<LugarAnuncio, { anuncio: Anuncio; fallo: boolean; quitar: () => void }>();

/** Carga un anuncio para la próxima vez (sin mostrarlo). */
export async function precargarAnuncio(lugar: LugarAnuncio): Promise<void> {
  if (precargados.has(lugar)) return;
  const ads = await modulo();
  if (!ads || precargados.has(lugar)) return;
  try {
    const anuncio = ads.RewardedAd.createForAdRequest(bloqueDeAnuncio(lugar), opciones());
    const guardado = { anuncio, fallo: false, quitar: () => {} };
    guardado.quitar = anuncio.addAdEventListener(ads.AdEventType.ERROR, () => {
      guardado.fallo = true;
    });
    precargados.set(lugar, guardado);
    anuncio.load();
  } catch {
    // Sin anuncio precargado: la próxima vez se carga en el momento.
  }
}

/**
 * Muestra un anuncio con recompensa (el precargado, si está listo; si no, lo carga). Devuelve 'recompensa' si se
 * vio completo, 'cerrado' si se cerró antes y 'error' si no hubo anuncio (sin conexión, sin inventario o el módulo
 * no está). Después precarga el próximo.
 */
export async function verAnuncioConRecompensa(lugar: LugarAnuncio = 'preguntas'): Promise<ResultadoAnuncio> {
  const ads = await modulo();
  if (!ads) return 'error';
  const pre = precargados.get(lugar);
  precargados.delete(lugar);
  pre?.quitar();
  let anuncio: Anuncio;
  try {
    anuncio = pre && !pre.fallo ? pre.anuncio : ads.RewardedAd.createForAdRequest(bloqueDeAnuncio(lugar), opciones());
  } catch {
    return 'error';
  }
  const { RewardedAdEventType, AdEventType } = ads;
  const resultado = await new Promise<ResultadoAnuncio>((resolver) => {
    let recompensa = false;
    let listo = false;
    const bajas: (() => void)[] = [];
    const terminar = (r: ResultadoAnuncio) => {
      if (listo) return;
      listo = true;
      clearTimeout(reloj);
      bajas.forEach((b) => b());
      resolver(r);
    };
    const reloj = setTimeout(() => terminar('error'), ESPERA_MS);
    const mostrar = () => {
      clearTimeout(reloj);
      void anuncio.show().catch(() => terminar('error'));
    };
    bajas.push(
      anuncio.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        recompensa = true;
      }),
      anuncio.addAdEventListener(AdEventType.CLOSED, () => terminar(recompensa ? 'recompensa' : 'cerrado')),
      anuncio.addAdEventListener(AdEventType.ERROR, () => terminar('error')),
    );
    if (anuncio.loaded) {
      mostrar();
    } else {
      bajas.push(anuncio.addAdEventListener(RewardedAdEventType.LOADED, mostrar));
      // El precargado ya está cargando; uno nuevo hay que pedirlo.
      if (!pre || pre.fallo) anuncio.load();
    }
  });
  // Se vio un anuncio: no se pone un intersticial justo después (D-50).
  if (resultado !== 'error') anotarOtroAnuncio();
  void precargarAnuncio(lugar);
  return resultado;
}
