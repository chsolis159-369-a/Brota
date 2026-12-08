/**
 * Suscripción Pro con RevenueCat (D-47), con el SDK simulado: configuración, identidad con la cuenta de Supabase,
 * ofertas de la tienda (precio y prueba gratis), compra con sus errores, restaurar y cerrar sesión.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import * as Compras from '@/servicios/compras';

const mockSdk = {
  configure: jest.fn(),
  addCustomerInfoUpdateListener: jest.fn(),
  getCustomerInfo: jest.fn(),
  logIn: jest.fn(async () => ({ customerInfo: {}, created: false })),
  logOut: jest.fn(async () => ({})),
  isAnonymous: jest.fn(async () => false),
  getOfferings: jest.fn(),
  purchasePackage: jest.fn(),
  restorePurchases: jest.fn(),
  checkTrialOrIntroductoryPriceEligibility: jest.fn(),
  invalidateCustomerInfoCache: jest.fn(async () => {}),
};
jest.mock(
  'react-native-purchases',
  () => ({
    __esModule: true,
    default: mockSdk,
    PACKAGE_TYPE: { MONTHLY: 'MONTHLY', ANNUAL: 'ANNUAL', LIFETIME: 'LIFETIME' },
    PURCHASES_ERROR_CODE: {
      PURCHASE_CANCELLED_ERROR: '1',
      PRODUCT_ALREADY_PURCHASED_ERROR: '6',
      NETWORK_ERROR: '10',
      PAYMENT_PENDING_ERROR: '20',
      OFFLINE_CONNECTION_ERROR: '35',
    },
    INTRO_ELIGIBILITY_STATUS: { INTRO_ELIGIBILITY_STATUS_ELIGIBLE: 2 },
  }),
  { virtual: false },
);
jest.mock('@/servicios/supabase', () => ({ supabase: null, asegurarSesion: jest.fn(async () => {}) }));


const info = (pro: boolean, gestion: string | null = null) => ({ entitlements: { active: pro ? { pro: { identifier: 'pro' } } : {} }, managementURL: gestion });
const paquete = (tipo: string, precio: string, libre: { unit: string; value: number } | null = null) => ({
  identifier: tipo,
  packageType: tipo,
  product: { identifier: `brota_pro_${tipo === 'MONTHLY' ? 'mensual' : 'anual'}`, priceString: precio, introPrice: null, defaultOption: libre ? { freePhase: { billingPeriod: libre } } : null },
});
const cliente = (id: string | null) =>
  ({ auth: { getSession: jest.fn(async () => ({ data: { session: id ? { user: { id } } : null } })) } }) as unknown as SupabaseClient;

const CLAVE = 'EXPO_PUBLIC_REVENUECAT_IOS_KEY';

describe('compras con RevenueCat (D-47)', () => {
  afterEach(() => {
    delete process.env[CLAVE];
  });

  it('sin la clave pública, modo simulado: no configura nada', () => {
    expect(Compras.hayCompras()).toBe(false);
    expect(Compras.iniciarCompras(jest.fn(), null)).toBe(false);
    expect(mockSdk.configure).not.toHaveBeenCalled();
  });

  it('con la clave configura una vez, vincula las compras con la cuenta de Supabase y avisa el plan', async () => {
    process.env[CLAVE] = 'appl_prueba';
    mockSdk.getCustomerInfo.mockResolvedValue(info(true, 'https://tienda/gestion'));
    const alCambiar = jest.fn();
    expect(Compras.iniciarCompras(alCambiar, cliente('usuario-1'))).toBe(true);
    expect(mockSdk.configure).toHaveBeenCalledWith({ apiKey: 'appl_prueba' });
    await new Promise((r) => setTimeout(r, 0));
    expect(mockSdk.logIn).toHaveBeenCalledWith('usuario-1');
    expect(alCambiar).toHaveBeenCalledWith({ pro: true, gestion: 'https://tienda/gestion' });
    // El oyente de RevenueCat también actualiza el plan.
    const oyente = mockSdk.addCustomerInfoUpdateListener.mock.calls[0][0] as (i: unknown) => void;
    oyente(info(false));
    expect(alCambiar).toHaveBeenLastCalledWith({ pro: false, gestion: null });
  });

  it('las ofertas traen el precio de la tienda y la prueba gratis solo si la da la tienda', async () => {
    mockSdk.getOfferings.mockResolvedValue({
      current: {
        availablePackages: [paquete('ANNUAL', 'ARS 49.999'), paquete('MONTHLY', 'ARS 5.999', { unit: 'WEEK', value: 2 }), paquete('LIFETIME', 'x')],
      },
    });
    const ofertas = await Compras.obtenerOfertas();
    expect(ofertas?.map(({ ciclo, precio, pruebaDias }) => ({ ciclo, precio, pruebaDias }))).toEqual([
      { ciclo: 'mensual', precio: 'ARS 5.999', pruebaDias: 14 },
      { ciclo: 'anual', precio: 'ARS 49.999', pruebaDias: null },
    ]);
    mockSdk.getOfferings.mockRejectedValueOnce(new Error('sin red'));
    expect(await Compras.obtenerOfertas()).toBeNull();
  });

  it('comprar: ok, cancelada, pendiente, sin conexión y ya suscripto', async () => {
    const oferta = { ciclo: 'mensual' as const, precio: 'ARS 5.999', pruebaDias: null, paquete: paquete('MONTHLY', 'ARS 5.999') };
    mockSdk.purchasePackage.mockResolvedValueOnce({ customerInfo: info(true) });
    expect((await Compras.comprar(oferta)).resultado).toBe('ok');
    for (const [error, esperado] of [
      [{ userCancelled: true, code: '1' }, 'cancelada'],
      [{ userCancelled: false, code: '20' }, 'pendiente'],
      [{ userCancelled: false, code: '10' }, 'sin_conexion'],
      [{ userCancelled: false, code: '35' }, 'sin_conexion'],
      [{ userCancelled: false, code: '6' }, 'ya_suscripto'],
      [{ userCancelled: false, code: '2' }, 'error'],
    ] as const) {
      mockSdk.purchasePackage.mockRejectedValueOnce(error);
      expect((await Compras.comprar(oferta)).resultado).toBe(esperado);
    }
  });

  it('restaurar compras: con Pro o sin compras activas', async () => {
    mockSdk.restorePurchases.mockResolvedValueOnce(info(true));
    expect((await Compras.restaurarCompras()).resultado).toBe('pro');
    mockSdk.restorePurchases.mockResolvedValueOnce(info(false));
    expect((await Compras.restaurarCompras()).resultado).toBe('sin_compras');
    mockSdk.restorePurchases.mockRejectedValueOnce({ code: '10' });
    expect((await Compras.restaurarCompras()).resultado).toBe('sin_conexion');
  });

  it('código de revisión: el servidor da Pro y la app lo ve sin esperar la caché (D-60)', async () => {
    const invoke = jest.fn();
    const conFunciones = {
      auth: { getSession: jest.fn(async () => ({ data: { session: { user: { id: 'revisor-1' } } } })) },
      functions: { invoke },
    } as unknown as SupabaseClient;
    invoke.mockResolvedValueOnce({ data: { ok: true, dias: 30 }, error: null });
    mockSdk.getCustomerInfo.mockResolvedValueOnce(info(true));
    const r = await Compras.canjearCodigo('BROTA-7K4Q-9XPM', conFunciones);
    expect(invoke).toHaveBeenCalledWith('codigo-revision', { body: { codigo: 'BROTA-7K4Q-9XPM' } });
    expect(mockSdk.logIn).toHaveBeenCalledWith('revisor-1');
    expect(mockSdk.invalidateCustomerInfoCache).toHaveBeenCalled();
    expect(r).toEqual({ resultado: 'pro', estado: { pro: true, gestion: null }, dias: 30 });
  });

  it('código de revisión: inválido, demasiados intentos, sin configurar, sin conexión o error', async () => {
    const invoke = jest.fn();
    const conFunciones = {
      auth: { getSession: jest.fn(async () => ({ data: { session: { user: { id: 'revisor-2' } } } })) },
      functions: { invoke },
    } as unknown as SupabaseClient;
    const http = (status: number) => ({ data: null, error: { context: { status } } });
    for (const [respuesta, esperado] of [
      [http(403), 'invalido'],
      [http(429), 'intentos'],
      [http(503), 'no_disponible'],
      [http(502), 'error'],
      [{ data: null, error: { name: 'FunctionsFetchError' } }, 'sin_conexion'],
    ] as const) {
      invoke.mockResolvedValueOnce(respuesta);
      expect((await Compras.canjearCodigo('X', conFunciones)).resultado).toBe(esperado);
    }
    // El servidor dijo que sí pero RevenueCat todavía no lo muestra: no se pasa a Pro.
    invoke.mockResolvedValueOnce({ data: { ok: true, dias: 30 }, error: null });
    mockSdk.getCustomerInfo.mockResolvedValueOnce(info(false));
    expect((await Compras.canjearCodigo('X', conFunciones)).resultado).toBe('error');
    // Sin servidor no hay códigos.
    expect((await Compras.canjearCodigo('X', null)).resultado).toBe('no_disponible');
  });

  it('al borrar la cuenta cierra la sesión de compras (si no es anónima)', async () => {
    await Compras.cerrarSesionCompras();
    expect(mockSdk.logOut).toHaveBeenCalledTimes(1);
    mockSdk.isAnonymous.mockResolvedValueOnce(true);
    await Compras.cerrarSesionCompras();
    expect(mockSdk.logOut).toHaveBeenCalledTimes(1);
  });

  it('los días de un período de la tienda', () => {
    expect(Compras.diasDelPeriodo('DAY', 14)).toBe(14);
    expect(Compras.diasDelPeriodo('WEEK', 2)).toBe(14);
    expect(Compras.diasDelPeriodo('MONTH', 1)).toBe(30);
    expect(Compras.diasDelPeriodo('UNKNOWN', 3)).toBe(0);
  });
});
