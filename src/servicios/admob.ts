import { Platform } from 'react-native';

/**
 * Núcleo de AdMob (D-49): consentimiento, configuración de los pedidos y arranque del SDK, una sola vez antes del
 * primer anuncio. Lo usan los anuncios con recompensa (D-38, D-48), el intersticial y los nativos (D-50).
 * - Consentimiento con UMP (`AdsConsent.gatherConsent`): donde la ley lo pide, Google muestra su formulario. Si no
 *   se puede pedir anuncios (`canRequestAds` falso), no se piden.
 * - Pedidos: contenido apto hasta «T» (adolescentes) y los teléfonos de prueba de
 *   EXPO_PUBLIC_ADMOB_DISPOSITIVOS_PRUEBA (separados por comas), para probar el build de producción sin generar
 *   tráfico inválido.
 * - Personalización: en Android la decide el consentimiento (el SDK lee la elección guardada); en iOS los anuncios
 *   siguen sin personalizar y no se pide permiso de seguimiento (D-38).
 */
type Ads = typeof import('react-native-google-mobile-ads');

export type AdMobListo = { ads: Ads; puedePedir: boolean };

/** Teléfonos de prueba de anuncios, de la variable pública (separados por comas). */
export function dispositivosDePrueba(texto: string = process.env.EXPO_PUBLIC_ADMOB_DISPOSITIVOS_PRUEBA ?? ''): string[] {
  return texto
    .split(',')
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}

/** Opciones de cada pedido: en iOS, sin personalizar; en Android, lo que diga el consentimiento. */
export const opcionesDePedido = (): { requestNonPersonalizedAdsOnly?: boolean } =>
  Platform.OS === 'ios' ? { requestNonPersonalizedAdsOnly: true } : {};

let preparando: Promise<AdMobListo | null> | null = null;
let opcionesDePrivacidad = false;

function cargarModulo(): Ads | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-google-mobile-ads') as Ads;
  } catch {
    return null;
  }
}

/**
 * Pide el consentimiento si hace falta, configura los pedidos y arranca el SDK. Se hace una vez por sesión; si
 * falla (sin conexión), se vuelve a intentar en el próximo anuncio. null si el módulo no está.
 */
export function prepararAnuncios(): Promise<AdMobListo | null> {
  preparando ??= (async () => {
    const ads = cargarModulo();
    if (!ads) return null;
    const prueba = dispositivosDePrueba();
    let puedePedir: boolean;
    try {
      const info = await ads.AdsConsent.gatherConsent({ testDeviceIdentifiers: prueba });
      puedePedir = info.canRequestAds;
      opcionesDePrivacidad = info.privacyOptionsRequirementStatus === ads.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
    } catch {
      // Sin conexión para el formulario: vale el consentimiento guardado, si hay.
      const info = await ads.AdsConsent.getConsentInfo().catch(() => null);
      puedePedir = info?.canRequestAds ?? false;
    }
    await ads.default().setRequestConfiguration({ maxAdContentRating: ads.MaxAdContentRating.T, testDeviceIdentifiers: prueba });
    await ads.default().initialize();
    return { ads, puedePedir };
  })().catch(() => null);
  const actual = preparando;
  // Si no se pudo (o no se puede pedir anuncios todavía), se reintenta la próxima vez.
  void actual.then((r) => {
    if ((!r || !r.puedePedir) && preparando === actual) preparando = null;
  });
  return actual;
}

/** El formulario de opciones de privacidad de los anuncios es obligatorio para esta persona (según UMP). */
export async function hayOpcionesDePrivacidad(): Promise<boolean> {
  await prepararAnuncios();
  return opcionesDePrivacidad;
}

/** Abre el formulario de Google para cambiar la elección de privacidad de los anuncios. */
export async function abrirOpcionesDePrivacidad(): Promise<void> {
  const ads = cargarModulo();
  if (!ads) return;
  try {
    await ads.AdsConsent.showPrivacyOptionsForm();
  } catch {
    // Sin conexión: no hay formulario para mostrar.
  }
}
