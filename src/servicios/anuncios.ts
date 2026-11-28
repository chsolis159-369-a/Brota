import { Platform } from 'react-native';

/**
 * Anuncio con recompensa de Google AdMob (D-38). Solo anuncios no personalizados: no hace falta pedir
 * permiso de seguimiento. Mientras no haya cuenta de AdMob se usan los bloques de PRUEBA de Google; los
 * reales van en EXPO_PUBLIC_ADMOB_REWARDED_ANDROID y EXPO_PUBLIC_ADMOB_REWARDED_IOS.
 */
export type ResultadoAnuncio = 'recompensa' | 'cerrado' | 'error';

const PRUEBA = {
  android: 'ca-app-pub-3940256099942544/5224354917',
  ios: 'ca-app-pub-3940256099942544/1712485313',
};

export function bloqueDeAnuncio(): string {
  const real = Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS : process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID;
  return real || (Platform.OS === 'ios' ? PRUEBA.ios : PRUEBA.android);
}

/** Tiempo máximo para que cargue el anuncio. */
const ESPERA_MS = 20_000;

let iniciado: Promise<unknown> | null = null;

/**
 * Carga y muestra un anuncio con recompensa. Devuelve 'recompensa' si se vio completo, 'cerrado' si se
 * cerró antes y 'error' si no hubo anuncio (sin conexión, sin inventario o el módulo no está).
 */
export async function verAnuncioConRecompensa(): Promise<ResultadoAnuncio> {
  let ads: typeof import('react-native-google-mobile-ads');
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ads = require('react-native-google-mobile-ads') as typeof import('react-native-google-mobile-ads');
    iniciado ??= ads.default().initialize();
    await iniciado;
  } catch {
    return 'error';
  }
  const { RewardedAd, RewardedAdEventType, AdEventType } = ads;
  const anuncio = RewardedAd.createForAdRequest(bloqueDeAnuncio(), { requestNonPersonalizedAdsOnly: true });
  return new Promise<ResultadoAnuncio>((resolver) => {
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
    bajas.push(
      anuncio.addAdEventListener(RewardedAdEventType.LOADED, () => {
        clearTimeout(reloj);
        void anuncio.show().catch(() => terminar('error'));
      }),
      anuncio.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        recompensa = true;
      }),
      anuncio.addAdEventListener(AdEventType.CLOSED, () => terminar(recompensa ? 'recompensa' : 'cerrado')),
      anuncio.addAdEventListener(AdEventType.ERROR, () => terminar('error')),
    );
    anuncio.load();
  });
}
