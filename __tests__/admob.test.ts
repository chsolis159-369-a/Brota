/** AdMob (D-49): consentimiento con UMP, configuración de los pedidos y el ID de la app al compilar. */
const mockConsent = { gatherConsent: jest.fn(), getConsentInfo: jest.fn(), showPrivacyOptionsForm: jest.fn(async () => ({})) };
const mockMobileAds = { setRequestConfiguration: jest.fn(async () => {}), initialize: jest.fn(async () => []) };
jest.mock('react-native-google-mobile-ads', () => ({
  __esModule: true,
  default: () => mockMobileAds,
  AdsConsent: mockConsent,
  AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: 'REQUIRED', NOT_REQUIRED: 'NOT_REQUIRED' },
  MaxAdContentRating: { T: 'T' },
}));

type Modulo = typeof import('@/servicios/admob');
const cargar = (): Modulo => {
  let m: Modulo | undefined;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    m = require('@/servicios/admob') as Modulo;
  });
  return m!;
};

beforeEach(() => {
  jest.clearAllMocks();
  delete process.env.EXPO_PUBLIC_ADMOB_DISPOSITIVOS_PRUEBA;
});

describe('AdMob (D-49)', () => {
  it('lee los teléfonos de prueba separados por comas', () => {
    const { dispositivosDePrueba } = cargar();
    expect(dispositivosDePrueba(' ABC123 , def-456,,')).toEqual(['ABC123', 'def-456']);
    expect(dispositivosDePrueba('')).toEqual([]);
  });

  it('pide el consentimiento, configura contenido apto hasta T con los teléfonos de prueba y arranca', async () => {
    process.env.EXPO_PUBLIC_ADMOB_DISPOSITIVOS_PRUEBA = 'ABC123';
    mockConsent.gatherConsent.mockResolvedValue({ canRequestAds: true, privacyOptionsRequirementStatus: 'REQUIRED' });
    const { prepararAnuncios, hayOpcionesDePrivacidad } = cargar();
    expect((await prepararAnuncios())?.puedePedir).toBe(true);
    expect(mockConsent.gatherConsent).toHaveBeenCalledWith({ testDeviceIdentifiers: ['ABC123'] });
    expect(mockMobileAds.setRequestConfiguration).toHaveBeenCalledWith({ maxAdContentRating: 'T', testDeviceIdentifiers: ['ABC123'] });
    expect(mockMobileAds.initialize).toHaveBeenCalledTimes(1);
    expect(await hayOpcionesDePrivacidad()).toBe(true);
    // Una sola vez por sesión.
    await prepararAnuncios();
    expect(mockConsent.gatherConsent).toHaveBeenCalledTimes(1);
  });

  it('sin consentimiento para pedir anuncios no pide y lo vuelve a intentar la próxima vez', async () => {
    mockConsent.gatherConsent.mockResolvedValueOnce({ canRequestAds: false, privacyOptionsRequirementStatus: 'NOT_REQUIRED' });
    const { prepararAnuncios } = cargar();
    expect((await prepararAnuncios())?.puedePedir).toBe(false);
    await new Promise((r) => setTimeout(r, 0));
    mockConsent.gatherConsent.mockResolvedValueOnce({ canRequestAds: true, privacyOptionsRequirementStatus: 'NOT_REQUIRED' });
    expect((await prepararAnuncios())?.puedePedir).toBe(true);
    expect(mockConsent.gatherConsent).toHaveBeenCalledTimes(2);
  });

  it('sin conexión para el formulario, vale el consentimiento guardado', async () => {
    mockConsent.gatherConsent.mockRejectedValue(new Error('sin red'));
    mockConsent.getConsentInfo.mockResolvedValue({ canRequestAds: true });
    const { prepararAnuncios } = cargar();
    expect((await prepararAnuncios())?.puedePedir).toBe(true);
  });

  it('en iOS los pedidos van sin personalizar; en Android decide el consentimiento', () => {
    const { opcionesDePedido } = cargar();
    // Las pruebas corren como iOS (jest-expo).
    expect(opcionesDePedido()).toEqual({ requestNonPersonalizedAdsOnly: true });
  });
});

describe('ID de la app de AdMob al compilar (plugins/admob.js)', () => {
  const mockPlugin = jest.fn((config: object, opciones: object) => ({ ...config, opciones }));
  jest.doMock('react-native-google-mobile-ads/app.plugin', () => ({ default: mockPlugin }), { virtual: true });
  afterEach(() => {
    delete process.env.ADMOB_ANDROID_APP_ID;
    delete process.env.ADMOB_IOS_APP_ID;
  });

  it('sin las variables usa los IDs de prueba de Google; con ellas, los reales', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const conAdmob = require('../plugins/admob.js') as (c: object) => { opciones: Record<string, unknown> };
    expect(conAdmob({}).opciones).toEqual({
      androidAppId: 'ca-app-pub-3940256099942544~3347511713',
      iosAppId: 'ca-app-pub-3940256099942544~1458002511',
      delayAppMeasurementInit: true,
      // iOS: los identificadores de SKAdNetwork que pide Google (D-62).
      skAdNetworkItems: expect.arrayContaining(['cstr6suwn9.skadnetwork']),
    });
    process.env.ADMOB_ANDROID_APP_ID = ' ca-app-pub-1234567890123456~1234567890 ';
    process.env.ADMOB_IOS_APP_ID = 'no-es-un-id';
    expect(conAdmob({}).opciones).toMatchObject({ androidAppId: 'ca-app-pub-1234567890123456~1234567890', iosAppId: 'ca-app-pub-3940256099942544~1458002511' });
  });
});
