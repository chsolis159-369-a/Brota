/**
 * Intersticial al terminar un test de módulo (D-50): los topes (regla pura) y el servicio que lo precarga y lo
 * muestra, con el SDK de anuncios simulado. Más la regla de las tarjetas nativas.
 */
import {
  ESTADO_ANUNCIOS_INICIAL,
  INTERSTICIAL,
  conIntersticial,
  conOtroAnuncio,
  conTestTerminado,
  puedeMostrarIntersticial,
  puedeMostrarNativo,
  type EstadoAnuncios,
} from '@/reglas/anuncios';

const MIN = 60_000;
const HOY = '2026-12-01';
const T0 = Date.UTC(2026, 11, 1, 15, 0, 0);

/** El estado después de terminar `n` tests. */
const tras = (e: EstadoAnuncios, n: number): EstadoAnuncios => Array.from({ length: n }).reduce<EstadoAnuncios>((x) => conTestTerminado(x), e);

describe('topes del intersticial (D-50)', () => {
  it('nunca el primer día de uso', () => {
    expect(puedeMostrarIntersticial(tras(ESTADO_ANUNCIOS_INICIAL, 2), T0, HOY, true)).toBe(false);
    expect(puedeMostrarIntersticial(tras(ESTADO_ANUNCIOS_INICIAL, 2), T0, HOY, false)).toBe(true);
  });

  it('como mucho uno cada 2 tests terminados', () => {
    expect(puedeMostrarIntersticial(tras(ESTADO_ANUNCIOS_INICIAL, 1), T0, HOY, false)).toBe(false);
    const visto = conIntersticial(tras(ESTADO_ANUNCIOS_INICIAL, 2), T0, HOY);
    expect(visto.testsDesdeUltimo).toBe(0);
    // Aunque pase una hora, hacen falta otros 2 tests.
    expect(puedeMostrarIntersticial(tras(visto, 1), T0 + 60 * MIN, HOY, false)).toBe(false);
    expect(puedeMostrarIntersticial(tras(visto, 2), T0 + 60 * MIN, HOY, false)).toBe(true);
  });

  it('al menos 5 minutos entre uno y otro', () => {
    const visto = tras(conIntersticial(tras(ESTADO_ANUNCIOS_INICIAL, 2), T0, HOY), 2);
    expect(puedeMostrarIntersticial(visto, T0 + 4 * MIN, HOY, false)).toBe(false);
    expect(puedeMostrarIntersticial(visto, T0 + INTERSTICIAL.minutosEntre * MIN, HOY, false)).toBe(true);
  });

  it('hasta 4 por día; al día siguiente se vuelve a contar', () => {
    let e = ESTADO_ANUNCIOS_INICIAL;
    let ahora = T0;
    for (let i = 0; i < INTERSTICIAL.maxPorDia; i++) {
      e = tras(e, 2);
      expect(puedeMostrarIntersticial(e, ahora, HOY, false)).toBe(true);
      e = conIntersticial(e, ahora, HOY);
      ahora += 10 * MIN;
    }
    expect(e.mostradosHoy).toBe(4);
    e = tras(e, 2);
    expect(puedeMostrarIntersticial(e, ahora, HOY, false)).toBe(false);
    expect(puedeMostrarIntersticial(e, ahora + 24 * 60 * MIN, '2026-12-02', false)).toBe(true);
    expect(conIntersticial(e, ahora + 24 * 60 * MIN, '2026-12-02').mostradosHoy).toBe(1);
  });

  it('nunca justo después de otro anuncio (el del Agente)', () => {
    const e = conOtroAnuncio(tras(ESTADO_ANUNCIOS_INICIAL, 2), T0);
    expect(puedeMostrarIntersticial(e, T0 + MIN, HOY, false)).toBe(false);
    expect(puedeMostrarIntersticial(e, T0 + INTERSTICIAL.minutosTrasOtroAnuncio * MIN, HOY, false)).toBe(true);
  });
});

describe('tarjetas de anuncio nativo (D-50)', () => {
  it('solo en Gratis, con los anuncios prendidos y nunca el primer día de uso', () => {
    expect(puedeMostrarNativo({ plan: 'gratis', activos: true, primerDia: false })).toBe(true);
    expect(puedeMostrarNativo({ plan: 'pro', activos: true, primerDia: false })).toBe(false);
    expect(puedeMostrarNativo({ plan: 'gratis', activos: false, primerDia: false })).toBe(false);
    expect(puedeMostrarNativo({ plan: 'gratis', activos: true, primerDia: true })).toBe(false);
  });
});

// SDK simulado: un intersticial que se carga, se muestra y se cierra.
type Oyente = () => void;
const mockOyentes = new Map<string, Set<Oyente>>();
const mockEmitir = (tipo: string) => [...(mockOyentes.get(tipo) ?? [])].forEach((f) => f());
const mockAnuncio = {
  loaded: false,
  load: jest.fn(),
  show: jest.fn(async () => {
    setTimeout(() => mockEmitir('closed'), 0);
  }),
  addAdEventListener: jest.fn((tipo: string, f: Oyente) => {
    if (!mockOyentes.has(tipo)) mockOyentes.set(tipo, new Set());
    mockOyentes.get(tipo)!.add(f);
    return () => void mockOyentes.get(tipo)?.delete(f);
  }),
};
const mockCrear = jest.fn((_bloque: string, _opciones: object) => mockAnuncio);
jest.mock('react-native-google-mobile-ads', () => ({
  __esModule: true,
  default: () => ({ setRequestConfiguration: async () => {}, initialize: async () => [] }),
  AdsConsent: { gatherConsent: async () => ({ canRequestAds: true, privacyOptionsRequirementStatus: 'NOT_REQUIRED' }) },
  AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: 'REQUIRED' },
  MaxAdContentRating: { T: 'T' },
  AdEventType: { LOADED: 'loaded', CLOSED: 'closed', ERROR: 'error' },
  InterstitialAd: { createForAdRequest: (b: string, o: object) => mockCrear(b, o) },
}));

type Modulos = {
  int: typeof import('@/servicios/intersticial');
  frec: typeof import('@/servicios/frecuenciaAnuncios');
  nat: typeof import('@/servicios/nativo');
};
/** Módulos nuevos en cada prueba: sin anuncio precargado y con la memoria del teléfono vacía. */
const cargar = (): Modulos => {
  let m: Modulos | undefined;
  jest.isolateModules(() => {
    /* eslint-disable @typescript-eslint/no-require-imports */
    m = {
      int: require('@/servicios/intersticial') as Modulos['int'],
      frec: require('@/servicios/frecuenciaAnuncios') as Modulos['frec'],
      nat: require('@/servicios/nativo') as Modulos['nat'],
    };
    /* eslint-enable @typescript-eslint/no-require-imports */
  });
  return m!;
};

describe('servicio del intersticial (D-50)', () => {
  const global_ = globalThis as { __DEV__?: boolean };
  const dev = global_.__DEV__;

  beforeEach(() => {
    jest.clearAllMocks();
    mockOyentes.clear();
    mockAnuncio.loaded = false;
  });
  afterEach(() => {
    global_.__DEV__ = dev;
    delete process.env.EXPO_PUBLIC_ADMOB_INTERSTICIAL_IOS;
    delete process.env.EXPO_PUBLIC_ADMOB_NATIVO_IOS;
  });

  it('bloques: en desarrollo, o sin el real, los de prueba de Google', () => {
    const { int, nat } = cargar();
    process.env.EXPO_PUBLIC_ADMOB_INTERSTICIAL_IOS = 'ca-app-pub-1111111111111111/5555555555';
    process.env.EXPO_PUBLIC_ADMOB_NATIVO_IOS = 'ca-app-pub-1111111111111111/6666666666';
    expect(int.bloqueIntersticial()).toBe('ca-app-pub-3940256099942544/4411468910');
    expect(nat.bloqueNativo()).toBe('ca-app-pub-3940256099942544/3986624511');
    global_.__DEV__ = false;
    expect(int.bloqueIntersticial()).toBe('ca-app-pub-1111111111111111/5555555555');
    expect(nat.bloqueNativo()).toBe('ca-app-pub-1111111111111111/6666666666');
    delete process.env.EXPO_PUBLIC_ADMOB_INTERSTICIAL_IOS;
    expect(int.bloqueIntersticial()).toBe('ca-app-pub-3940256099942544/4411468910');
  });

  it('el primer día de uso no se pide ninguno', async () => {
    const { int, frec } = cargar();
    frec.anotarPrimerUso();
    frec.guardarEstadoAnuncios({ ...ESTADO_ANUNCIOS_INICIAL, testsDesdeUltimo: 5 });
    await int.precargarIntersticial();
    expect(mockCrear).not.toHaveBeenCalled();
  });

  it('se precarga solo si podría tocar al terminar el test que empieza', async () => {
    const { int, frec } = cargar();
    frec.anotarPrimerUso('2020-01-01');
    // Primer test desde el último intersticial: no toca.
    await int.precargarIntersticial();
    expect(mockCrear).not.toHaveBeenCalled();
    // Segundo test: sí.
    frec.guardarEstadoAnuncios(conTestTerminado(ESTADO_ANUNCIOS_INICIAL));
    await int.precargarIntersticial();
    expect(mockCrear).toHaveBeenCalledTimes(1);
    expect(mockAnuncio.load).toHaveBeenCalledTimes(1);
    // Ya precargado: no se pide otro.
    await int.precargarIntersticial();
    expect(mockCrear).toHaveBeenCalledTimes(1);
  });

  it('si al terminar no está listo, se sigue sin anuncio (y el test cuenta igual)', async () => {
    const { int, frec } = cargar();
    frec.anotarPrimerUso('2020-01-01');
    frec.guardarEstadoAnuncios(conTestTerminado(ESTADO_ANUNCIOS_INICIAL));
    await int.precargarIntersticial();
    expect(await int.intersticialAlTerminarTest(T0, HOY)).toBe(false);
    expect(mockAnuncio.show).not.toHaveBeenCalled();
    expect(frec.leerEstadoAnuncios().testsDesdeUltimo).toBe(2);
  });

  it('cargado y con los topes a favor, se muestra después de la pausa y se anota', async () => {
    const { int, frec } = cargar();
    frec.anotarPrimerUso('2020-01-01');
    frec.guardarEstadoAnuncios(conTestTerminado(ESTADO_ANUNCIOS_INICIAL));
    await int.precargarIntersticial();
    mockAnuncio.loaded = true;
    const antes = Date.now();
    expect(await int.intersticialAlTerminarTest(T0, HOY)).toBe(true);
    expect(Date.now() - antes).toBeGreaterThanOrEqual(int.PAUSA_INTERSTICIAL_MS - 50);
    expect(mockAnuncio.show).toHaveBeenCalledTimes(1);
    expect(frec.leerEstadoAnuncios()).toMatchObject({ testsDesdeUltimo: 0, ultimoIntersticial: T0, dia: HOY, mostradosHoy: 1 });
  });

  it('nunca justo después de un anuncio con recompensa', async () => {
    const { int, frec } = cargar();
    frec.anotarPrimerUso('2020-01-01');
    frec.guardarEstadoAnuncios(conTestTerminado(ESTADO_ANUNCIOS_INICIAL));
    await int.precargarIntersticial();
    mockAnuncio.loaded = true;
    frec.anotarOtroAnuncio(T0 - MIN);
    expect(await int.intersticialAlTerminarTest(T0, HOY)).toBe(false);
    expect(mockAnuncio.show).not.toHaveBeenCalled();
  });

  it('«Borrar mi cuenta y todos los datos» borra también esta memoria', () => {
    const { frec } = cargar();
    frec.anotarPrimerUso('2020-01-01');
    frec.anotarOtroAnuncio(T0);
    expect(frec.esPrimerDiaDeUso(HOY)).toBe(false);
    frec.borrarMemoriaDeAnuncios();
    expect(frec.leerEstadoAnuncios()).toEqual(ESTADO_ANUNCIOS_INICIAL);
    expect(frec.esPrimerDiaDeUso(HOY)).toBe(true);
  });
});
