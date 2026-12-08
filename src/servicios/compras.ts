import { Platform } from 'react-native';
import type { CustomerInfo, PurchasesError, PurchasesPackage } from 'react-native-purchases';

import type { SupabaseClient } from '@supabase/supabase-js';

import { ID_APP } from '@/config/flags';

import { asegurarSesion, supabase } from './supabase';

/**
 * Suscripción Pro con RevenueCat (D-47, H5). Configura el SDK con la clave pública de la plataforma
 * (EXPO_PUBLIC_REVENUECAT_ANDROID_KEY o EXPO_PUBLIC_REVENUECAT_IOS_KEY); sin clave, modo simulado: nadie es
 * Pro y el paywall avisa que el cobro todavía no está disponible (D-09). El plan sale del entitlement `pro`.
 * Las compras se vinculan con la cuenta anónima de Supabase (`Purchases.logIn`), así el servidor confirma Pro
 * con el mismo ID (`esPro(user.id)`). El SDK se carga recién al usarlo: en las pruebas no hay módulo nativo.
 */
export const ENTITLEMENT_PRO = 'pro';

export type Ciclo = 'mensual' | 'anual';

/** Un paquete de Pro tal como lo da la tienda: precio con su moneda y, si corresponde, los días gratis. */
export type OfertaPro = {
  ciclo: Ciclo;
  /** Precio que muestra la tienda (nunca escrito a mano). */
  precio: string;
  /** Días de prueba gratis, solo si la tienda dice que esta persona puede usarlos. */
  pruebaDias: number | null;
  /** Paquete de RevenueCat (opaco para las pantallas). */
  paquete: unknown;
};

export type EstadoSuscripcion = { pro: boolean; gestion: string | null };

export type ResultadoCompra = 'ok' | 'cancelada' | 'pendiente' | 'sin_conexion' | 'ya_suscripto' | 'error';
export type ResultadoRestaurar = 'pro' | 'sin_compras' | 'sin_conexion' | 'error';

type Sdk = typeof import('react-native-purchases');

const clave = (): string =>
  (Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY) ?? '';

/** Hay cobro real: la app se compiló con la clave pública de RevenueCat de su plataforma. */
export const hayCompras = (): boolean => clave() !== '';

let sdkCargado: Sdk | null = null;
function sdk(): Sdk | null {
  if (sdkCargado) return sdkCargado;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    sdkCargado = require('react-native-purchases') as Sdk;
    return sdkCargado;
  } catch {
    return null;
  }
}

let configurado = false;
let ultimoId: string | null = null;

export const estadoDe = (info: CustomerInfo): EstadoSuscripcion => ({
  pro: info.entitlements.active[ENTITLEMENT_PRO] !== undefined,
  gestion: info.managementURL ?? null,
});

/**
 * Configura RevenueCat (una vez) y avisa cada cambio de la suscripción. Devuelve false en modo simulado.
 * Si ya hay sesión de Supabase, vincula las compras con esa cuenta.
 */
export function iniciarCompras(alCambiar: (e: EstadoSuscripcion) => void, cliente: SupabaseClient | null = supabase): boolean {
  if (!hayCompras()) return false;
  const P = sdk();
  if (!P) return false;
  try {
    if (!configurado) {
      P.default.configure({ apiKey: clave() });
      configurado = true;
    }
    P.default.addCustomerInfoUpdateListener((info) => alCambiar(estadoDe(info)));
  } catch {
    return false;
  }
  void (async () => {
    try {
      await identificarCompras(false, cliente);
      alCambiar(estadoDe(await P.default.getCustomerInfo()));
    } catch {
      // Sin conexión: queda el plan guardado y RevenueCat avisa cuando se actualice.
    }
  })();
  return true;
}

/**
 * Vincula las compras con la cuenta anónima de Supabase: `Purchases.logIn(<id>)`. Con `crearSesion`, la crea si
 * no existe (antes de comprar o restaurar). Si una compra se hizo sin vincular, RevenueCat la pasa a este ID.
 */
export async function identificarCompras(crearSesion: boolean, cliente: SupabaseClient | null = supabase): Promise<void> {
  const P = sdk();
  if (!configurado || !P || !cliente) return;
  if (crearSesion) await asegurarSesion(cliente);
  const { data } = await cliente.auth.getSession();
  const id = data.session?.user?.id;
  if (!id || id === ultimoId) return;
  await P.default.logIn(id);
  ultimoId = id;
}

/** Días de un período ISO 8601 de la tienda (P14D, P2W, P1M). */
export function diasDelPeriodo(unidad: string, cantidad: number): number {
  switch (unidad) {
    case 'DAY':
      return cantidad;
    case 'WEEK':
      return cantidad * 7;
    case 'MONTH':
      return cantidad * 30;
    case 'YEAR':
      return cantidad * 365;
    default:
      return 0;
  }
}

/**
 * Días gratis de un paquete, si la persona puede usarlos. En Android, Google Play da solo las ofertas que le
 * corresponden (`defaultOption.freePhase`); en iOS, la oferta introductoria gratis, si la tienda dice que es
 * elegible.
 */
async function diasGratis(P: Sdk, paquete: PurchasesPackage): Promise<number | null> {
  const producto = paquete.product;
  const libre = producto.defaultOption?.freePhase;
  if (libre) return diasDelPeriodo(libre.billingPeriod.unit, libre.billingPeriod.value) || null;
  const intro = producto.introPrice;
  if (Platform.OS !== 'ios' || !intro || intro.price !== 0) return null;
  const eleg = await P.default.checkTrialOrIntroductoryPriceEligibility([producto.identifier]).catch(() => null);
  if (eleg?.[producto.identifier]?.status !== P.INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE) return null;
  return diasDelPeriodo(intro.periodUnit, intro.periodNumberOfUnits * Math.max(1, intro.cycles)) || null;
}

/** Paquetes mensual y anual del offering por defecto, con el precio de la tienda. null si no se pudieron traer. */
export async function obtenerOfertas(): Promise<OfertaPro[] | null> {
  const P = sdk();
  if (!configurado || !P) return null;
  try {
    const actual = (await P.default.getOfferings()).current;
    if (!actual) return null;
    const ofertas: OfertaPro[] = [];
    for (const paquete of actual.availablePackages) {
      const ciclo: Ciclo | null =
        paquete.packageType === P.PACKAGE_TYPE.MONTHLY ? 'mensual' : paquete.packageType === P.PACKAGE_TYPE.ANNUAL ? 'anual' : null;
      if (!ciclo) continue;
      ofertas.push({ ciclo, precio: paquete.product.priceString, pruebaDias: await diasGratis(P, paquete), paquete });
    }
    return ofertas.sort((a, b) => (a.ciclo === b.ciclo ? 0 : a.ciclo === 'mensual' ? -1 : 1));
  } catch {
    return null;
  }
}

/** Traduce un error de RevenueCat al resultado que muestra el paywall. */
export function resultadoDeError(e: unknown, P: Sdk | null = sdk()): ResultadoCompra {
  const err = e as Partial<PurchasesError> | null;
  const codigos = P?.PURCHASES_ERROR_CODE;
  if (!err) return 'error';
  if (err.userCancelled || err.code === codigos?.PURCHASE_CANCELLED_ERROR) return 'cancelada';
  if (err.code === codigos?.PAYMENT_PENDING_ERROR) return 'pendiente';
  if (err.code === codigos?.NETWORK_ERROR || err.code === codigos?.OFFLINE_CONNECTION_ERROR) return 'sin_conexion';
  if (err.code === codigos?.PRODUCT_ALREADY_PURCHASED_ERROR) return 'ya_suscripto';
  return 'error';
}

/** Compra un paquete. Antes vincula la compra con la cuenta de Supabase (si no se puede, la vincula después). */
export async function comprar(oferta: OfertaPro): Promise<{ resultado: ResultadoCompra; estado?: EstadoSuscripcion }> {
  const P = sdk();
  if (!configurado || !P) return { resultado: 'error' };
  await identificarCompras(true).catch(() => {});
  try {
    const { customerInfo } = await P.default.purchasePackage(oferta.paquete as PurchasesPackage);
    const estado = estadoDe(customerInfo);
    return { resultado: estado.pro ? 'ok' : 'pendiente', estado };
  } catch (e) {
    return { resultado: resultadoDeError(e, P) };
  }
}

/** "Restaurar compras": recupera la suscripción de la cuenta de la tienda (y la pasa a esta cuenta, si estaba en otra). */
export async function restaurarCompras(): Promise<{ resultado: ResultadoRestaurar; estado?: EstadoSuscripcion }> {
  const P = sdk();
  if (!configurado || !P) return { resultado: 'error' };
  await identificarCompras(true).catch(() => {});
  try {
    const estado = estadoDe(await P.default.restorePurchases());
    return { resultado: estado.pro ? 'pro' : 'sin_compras', estado };
  } catch (e) {
    return { resultado: resultadoDeError(e, P) === 'sin_conexion' ? 'sin_conexion' : 'error' };
  }
}

export type ResultadoCodigo = 'pro' | 'invalido' | 'intentos' | 'sin_conexion' | 'no_disponible' | 'error';

/**
 * Código de acceso para la revisión de las tiendas (D-60): el servidor (`codigo-revision`) le da a esta cuenta el
 * entitlement `pro` en RevenueCat por unos días, sin compra. Después se pide a RevenueCat el estado nuevo (sin la
 * caché del SDK, que puede tener hasta 5 minutos), así la app pasa a Pro enseguida.
 */
export async function canjearCodigo(
  codigo: string,
  cliente: SupabaseClient | null = supabase,
): Promise<{ resultado: ResultadoCodigo; estado?: EstadoSuscripcion; dias?: number }> {
  const P = sdk();
  if (!configurado || !P || !cliente) return { resultado: 'no_disponible' };
  try {
    // Sesión anónima y compras vinculadas a ella: el servidor le da Pro a ese mismo ID.
    await identificarCompras(true, cliente);
  } catch {
    return { resultado: 'sin_conexion' };
  }
  const { data, error } = await cliente.functions.invoke<{ ok?: boolean; dias?: number }>('codigo-revision', { body: { codigo } });
  if (error) {
    const estadoHttp = (error as { context?: { status?: number } }).context?.status;
    if (estadoHttp === 403) return { resultado: 'invalido' };
    if (estadoHttp === 429) return { resultado: 'intentos' };
    if (estadoHttp === 503) return { resultado: 'no_disponible' };
    return { resultado: estadoHttp ? 'error' : 'sin_conexion' };
  }
  if (!data?.ok) return { resultado: 'error' };
  try {
    await P.default.invalidateCustomerInfoCache();
    const estado = estadoDe(await P.default.getCustomerInfo());
    return { resultado: estado.pro ? 'pro' : 'error', estado, dias: data.dias };
  } catch {
    return { resultado: 'sin_conexion' };
  }
}

/** Página de la tienda para gestionar o cancelar la suscripción, si RevenueCat no da una propia. */
export const URL_SUSCRIPCIONES_TIENDA =
  Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : `https://play.google.com/store/account/subscriptions?package=${ID_APP}`;

/** Al borrar la cuenta: las compras dejan de estar vinculadas a esta cuenta en el teléfono. */
export async function cerrarSesionCompras(): Promise<void> {
  const P = sdk();
  ultimoId = null;
  if (!configurado || !P) return;
  try {
    if (!(await P.default.isAnonymous())) await P.default.logOut();
  } catch {
    // Sin conexión o ya anónimo: no hay nada más para hacer.
  }
}
