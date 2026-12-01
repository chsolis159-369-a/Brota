/** Bloques de anuncios con recompensa por lugar (D-38, D-48): en desarrollo, o sin el real, los de prueba de Google. */
import { bloqueDeAnuncio } from '@/servicios/anuncios';

const PRUEBA_IOS = 'ca-app-pub-3940256099942544/1712485313';
const global_ = globalThis as { __DEV__?: boolean };

describe('bloques de anuncios con recompensa', () => {
  const dev = global_.__DEV__;
  afterEach(() => {
    global_.__DEV__ = dev;
    delete process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS;
    delete process.env.EXPO_PUBLIC_ADMOB_REWARDED_FOTO_IOS;
  });

  it('en desarrollo siempre son los de prueba, aunque esté el real', () => {
    process.env.EXPO_PUBLIC_ADMOB_REWARDED_FOTO_IOS = 'ca-app-pub-1111111111111111/2222222222';
    expect(bloqueDeAnuncio('foto')).toBe(PRUEBA_IOS);
  });

  it('en una versión publicada, cada lugar usa su bloque real; sin él, el de prueba', () => {
    global_.__DEV__ = false;
    process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS = 'ca-app-pub-1111111111111111/3333333333';
    process.env.EXPO_PUBLIC_ADMOB_REWARDED_FOTO_IOS = 'ca-app-pub-1111111111111111/4444444444';
    expect(bloqueDeAnuncio('preguntas')).toBe('ca-app-pub-1111111111111111/3333333333');
    expect(bloqueDeAnuncio('foto')).toBe('ca-app-pub-1111111111111111/4444444444');
    delete process.env.EXPO_PUBLIC_ADMOB_REWARDED_FOTO_IOS;
    expect(bloqueDeAnuncio('foto')).toBe(PRUEBA_IOS);
  });
});
