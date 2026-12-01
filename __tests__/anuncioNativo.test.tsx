/**
 * Tarjeta de anuncio nativo (D-50): solo en Gratis, nunca el primer día de uso, marcada «Anuncio» y sin ocupar
 * lugar si no hay anuncio. Con el SDK de anuncios simulado. Y los únicos lugares donde puede aparecer.
 */
import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';

import { act, render, screen, waitFor } from '@testing-library/react-native';

import { AnuncioNativo } from '@/componentes/AnuncioNativo';
import i18n from '@/i18n';
import { almacen } from '@/servicios/almacen';
import { anotarPrimerUso } from '@/servicios/frecuenciaAnuncios';
import { useApp } from '@/store/app';

const mockAnuncio = {
  headline: 'Semillas de estación',
  advertiser: 'Vivero de prueba',
  body: 'Tomates, lechugas y aromáticas.',
  callToAction: 'Ver más',
  icon: { url: 'https://example.com/icono.png', scale: 1 },
  destroy: jest.fn(),
};
const mockCrear = jest.fn();
type MockProps = { children?: import('react').ReactNode; testID?: string; style?: object };
jest.mock('react-native-google-mobile-ads', () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const React = require('react') as typeof import('react');
  const { View } = require('react-native') as typeof import('react-native');
  /* eslint-enable @typescript-eslint/no-require-imports */
  return {
    __esModule: true,
    default: () => ({ setRequestConfiguration: async () => {}, initialize: async () => [] }),
    AdsConsent: { gatherConsent: async () => ({ canRequestAds: true, privacyOptionsRequirementStatus: 'NOT_REQUIRED' }) },
    AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: 'REQUIRED' },
    MaxAdContentRating: { T: 'T' },
    NativeAd: { createForAdRequest: (...a: unknown[]) => mockCrear(...a) },
    NativeAdView: ({ children, testID, style }: MockProps) => React.createElement(View, { testID, style }, children),
    NativeAsset: ({ children }: MockProps) => children,
    NativeAssetType: { ICON: 'icon', HEADLINE: 'headline', ADVERTISER: 'advertiser', BODY: 'body', CALL_TO_ACTION: 'callToAction' },
    NativeMediaView: () => null,
  };
});

/** Deja que termine la carga del anuncio (promesas pendientes). */
const esperarCarga = () => waitFor(() => expect(mockCrear).toHaveBeenCalled());

beforeEach(async () => {
  jest.clearAllMocks();
  mockCrear.mockResolvedValue(mockAnuncio);
  useApp.setState({ plan: 'gratis' });
  almacen.borrar('brota.primerUso');
  anotarPrimerUso('2020-01-01');
  delete process.env.EXPO_PUBLIC_ANUNCIOS_APAGADOS;
  await i18n.changeLanguage('es-AR');
});

describe('tarjeta de anuncio nativo (D-50)', () => {
  it('en Gratis muestra el anuncio con la etiqueta «Anuncio», que lee el lector de pantalla', async () => {
    await render(<AnuncioNativo />);
    expect(await screen.findByTestId('anuncio-nativo')).toBeTruthy();
    expect(screen.getByText('Anuncio')).toBeTruthy();
    expect(screen.getByText('Semillas de estación')).toBeTruthy();
    expect(screen.getByText('Vivero de prueba')).toBeTruthy();
    expect(screen.getByText('Ver más')).toBeTruthy();
  });

  it('la etiqueta va en el idioma elegido', async () => {
    await i18n.changeLanguage('en');
    await render(<AnuncioNativo />);
    expect(await screen.findByText('Ad')).toBeTruthy();
  });

  it('al salir de la pantalla libera el anuncio', async () => {
    const { unmount } = await render(<AnuncioNativo />);
    await screen.findByTestId('anuncio-nativo');
    await unmount();
    expect(mockAnuncio.destroy).toHaveBeenCalled();
  });

  it('si no hay anuncio, la tarjeta no ocupa lugar', async () => {
    mockCrear.mockRejectedValue(new Error('sin inventario'));
    await render(<AnuncioNativo />);
    await esperarCarga();
    expect(screen.toJSON()).toBeNull();
  });

  it('en Pro no se pide ningún anuncio', async () => {
    useApp.setState({ plan: 'pro' });
    await render(<AnuncioNativo />);
    expect(screen.toJSON()).toBeNull();
    expect(mockCrear).not.toHaveBeenCalled();
  });

  it('el primer día de uso no se pide ninguno', async () => {
    almacen.borrar('brota.primerUso');
    await render(<AnuncioNativo />);
    expect(screen.toJSON()).toBeNull();
    expect(mockCrear).not.toHaveBeenCalled();
  });

  it('con los anuncios apagados (APK de los flujos de Maestro) no se pide ninguno', async () => {
    process.env.EXPO_PUBLIC_ANUNCIOS_APAGADOS = '1';
    await render(<AnuncioNativo />);
    expect(screen.toJSON()).toBeNull();
    expect(mockCrear).not.toHaveBeenCalled();
  });

  it('si pasa a Pro con la tarjeta en pantalla, desaparece', async () => {
    await render(<AnuncioNativo />);
    await screen.findByTestId('anuncio-nativo');
    await act(async () => useApp.setState({ plan: 'pro' }));
    expect(screen.queryByTestId('anuncio-nativo')).toBeNull();
    expect(mockAnuncio.destroy).toHaveBeenCalled();
  });
});

describe('dónde puede haber tarjetas de anuncio (D-50)', () => {
  /** Archivos de pantallas (src/app) que usan la tarjeta. */
  const pantallas = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const ruta = join(dir, f);
      if (statSync(ruta).isDirectory()) return pantallas(ruta);
      return /\.tsx?$/.test(f) && readFileSync(ruta, 'utf8').includes('<AnuncioNativo') ? [relative('src/app', ruta).replace(/\\/g, '/')] : [];
    });

  it('solo en Hoy, la lista de módulos, las lecciones y el glosario', () => {
    // Nunca en el onboarding, Mis cultivos, el detalle del cultivo y su bitácora, los exámenes y la constancia,
    // Plan ni Configuración.
    expect(pantallas('src/app').sort()).toEqual(['(tabs)/aprender/glosario.tsx', '(tabs)/aprender/index.tsx', '(tabs)/aprender/modulo/[id].tsx', '(tabs)/index.tsx']);
  });

  it('una por pantalla', () => {
    for (const f of pantallas('src/app')) {
      expect(readFileSync(join('src/app', f), 'utf8').split('<AnuncioNativo').length - 1).toBe(1);
    }
  });
});
