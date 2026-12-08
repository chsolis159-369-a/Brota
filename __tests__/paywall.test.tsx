/**
 * Paywall en Plan (D-47), con el servicio de compras simulado: precios y prueba gratis de la tienda, renovación,
 * compra con sus resultados, restaurar, gestionar la suscripción y la versión publicada sin cobro.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';

import PantallaPlan from '@/app/(tabs)/plan';
import { inicializarDatos, migrar } from '@/db';
import '@/i18n';
import { escucharEventos, type Evento } from '@/servicios/analytics';
import { useApp } from '@/store/app';
import { useDatos } from '@/store/datos';

import { abrirBaseDePrueba } from './ayudas/sqlite-node';

jest.setTimeout(20000);

jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: jest.fn(), push: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({ origen: 'cultivos' }),
  // Como al enfocar la pantalla: corre el efecto una vez.
  useFocusEffect: (cb: () => void) => {
    const { useEffect } = jest.requireActual('react');
    useEffect(cb, [cb]);
  },
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('@/servicios/enlaces', () => ({ abrirEnlace: jest.fn(async () => {}) }));

const OFERTAS = [
  { ciclo: 'mensual', precio: 'ARS 5.999', pruebaDias: 14, paquete: {} },
  { ciclo: 'anual', precio: 'ARS 49.999', pruebaDias: null, paquete: {} },
];
const mockCompras = {
  hayCompras: jest.fn(() => true),
  obtenerOfertas: jest.fn(async () => OFERTAS),
  comprar: jest.fn(),
  restaurarCompras: jest.fn(),
  canjearCodigo: jest.fn(),
};
jest.mock('@/servicios/compras', () => ({
  hayCompras: () => mockCompras.hayCompras(),
  obtenerOfertas: () => mockCompras.obtenerOfertas(),
  comprar: (o: unknown) => mockCompras.comprar(o),
  restaurarCompras: () => mockCompras.restaurarCompras(),
  canjearCodigo: (c: string) => mockCompras.canjearCodigo(c),
  cerrarSesionCompras: async () => {},
  URL_SUSCRIPCIONES_TIENDA: 'https://tienda/suscripciones',
}));

const { abrirEnlace } = jest.requireMock('@/servicios/enlaces') as { abrirEnlace: jest.Mock };
let eventos: { e: Evento; p: Record<string, unknown> }[] = [];
let dejarDeEscuchar = () => {};

beforeEach(async () => {
  jest.clearAllMocks();
  mockCompras.hayCompras.mockReturnValue(true);
  mockCompras.obtenerOfertas.mockResolvedValue(OFERTAS);
  const db = abrirBaseDePrueba();
  await migrar(db);
  await inicializarDatos(db);
  await useDatos.getState().cargar(db);
  useApp.setState({ plan: 'gratis', gestion: null, chat: [] });
  eventos = [];
  dejarDeEscuchar = escucharEventos((e, p) => eventos.push({ e, p }));
});
afterEach(() => dejarDeEscuchar());

describe('paywall (D-47)', () => {
  it('muestra los precios y la prueba gratis de la tienda, la renovación, restaurar y los enlaces', async () => {
    await render(<PantallaPlan />);
    expect(await screen.findByText('Probá 14 días gratis · después ARS 5.999 por mes')).toBeTruthy();
    expect(screen.getByText('Elegir Pro anual · ARS 49.999 por año')).toBeTruthy();
    expect(screen.getByText('ARS 5.999 por mes · o ARS 49.999 por año')).toBeTruthy();
    expect(screen.getByText(/^La suscripción se renueva automáticamente al final de cada período/)).toBeTruthy();
    expect(screen.getByText('Restaurar compras')).toBeTruthy();
    // Sin precios escritos a mano ni el cambio local de la versión de prueba.
    expect(screen.queryByText(/US\$ 5\.99/)).toBeNull();
    expect(screen.queryByText('El cobro real se conecta después. Por ahora el cambio es solo local.')).toBeNull();
    await fireEvent.press(screen.getByText('Términos y condiciones'));
    expect(abrirEnlace).toHaveBeenCalledWith('https://chsolis159-369-a.github.io/terminos.html');
    expect(eventos).toContainEqual({ e: 'paywall_visto', p: { origen: 'cultivos', plan: 'gratis' } });
  });

  it('comprar con prueba gratis activa Pro y registra la compra y la prueba', async () => {
    mockCompras.comprar.mockResolvedValue({ resultado: 'ok', estado: { pro: true, gestion: 'https://tienda/gestion' } });
    await render(<PantallaPlan />);
    await fireEvent.press(await screen.findByTestId('comprar-mensual'));
    expect(mockCompras.comprar).toHaveBeenCalledWith(OFERTAS[0]);
    expect(screen.getByText('¡Listo! Ya tenés Pro.')).toBeTruthy();
    expect(useApp.getState().plan).toBe('pro');
    expect(useDatos.getState().perfil.plan).toBe('pro');
    expect(eventos.map((x) => x.e)).toEqual(expect.arrayContaining(['compra_ok', 'trial_iniciado']));
    await fireEvent.press(screen.getByTestId('gestionar-suscripcion'));
    expect(abrirEnlace).toHaveBeenCalledWith('https://tienda/gestion');
  });

  it('si la persona cancela no muestra nada; un pago pendiente se avisa', async () => {
    await render(<PantallaPlan />);
    mockCompras.comprar.mockResolvedValueOnce({ resultado: 'cancelada' });
    await fireEvent.press(await screen.findByTestId('comprar-anual'));
    expect(screen.queryByText(/pendiente|No se pudo/)).toBeNull();
    mockCompras.comprar.mockResolvedValueOnce({ resultado: 'pendiente' });
    await fireEvent.press(screen.getByTestId('comprar-anual'));
    expect(screen.getByText('Tu pago quedó pendiente. Cuando la tienda lo confirme, se activa Pro.')).toBeTruthy();
    expect(useApp.getState().plan).toBe('gratis');
  });

  it('restaurar compras recupera Pro', async () => {
    mockCompras.restaurarCompras.mockResolvedValue({ resultado: 'pro', estado: { pro: true, gestion: null } });
    await render(<PantallaPlan />);
    await fireEvent.press(await screen.findByTestId('restaurar-compras'));
    expect(screen.getByText('Listo: recuperamos tu suscripción Pro.')).toBeTruthy();
    expect(useApp.getState().plan).toBe('pro');
  });

  it('el código de acceso para la revisión activa Pro (D-60)', async () => {
    mockCompras.canjearCodigo.mockResolvedValueOnce({ resultado: 'invalido' });
    mockCompras.canjearCodigo.mockResolvedValueOnce({ resultado: 'pro', estado: { pro: true, gestion: null }, dias: 30 });
    await render(<PantallaPlan />);
    await fireEvent.press(await screen.findByText('¿Tenés un código de acceso?'));
    // Sin escribir nada, el botón no hace nada.
    await fireEvent.press(screen.getByTestId('activar-codigo'));
    expect(mockCompras.canjearCodigo).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByTestId('campo-codigo'), 'brota-0000');
    await fireEvent.press(screen.getByTestId('activar-codigo'));
    expect(await screen.findByText('Ese código no es válido. Revisalo y probá de nuevo.')).toBeTruthy();
    expect(useApp.getState().plan).toBe('gratis');
    await fireEvent.changeText(screen.getByTestId('campo-codigo'), 'BROTA-7K4Q-9XPM');
    await fireEvent.press(screen.getByTestId('activar-codigo'));
    expect(await screen.findByText('Listo: Pro quedó activado por 30 días.')).toBeTruthy();
    expect(mockCompras.canjearCodigo).toHaveBeenLastCalledWith('BROTA-7K4Q-9XPM');
    expect(useApp.getState().plan).toBe('pro');
    // Con Pro ya no se ofrece el código.
    expect(screen.queryByText('¿Tenés un código de acceso?')).toBeNull();
  });

  it('sin precios (sin conexión) deja reintentar', async () => {
    mockCompras.obtenerOfertas.mockResolvedValueOnce(null as never);
    await render(<PantallaPlan />);
    expect(await screen.findByText('No pude cargar los precios de la tienda. Revisá tu conexión y probá de nuevo.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Reintentar'));
    expect(await screen.findByTestId('comprar-mensual')).toBeTruthy();
    expect(mockCompras.obtenerOfertas).toHaveBeenCalledTimes(2);
  });

  it('en una versión publicada sin la clave de RevenueCat, nadie es Pro y se avisa que el cobro no está', async () => {
    mockCompras.hayCompras.mockReturnValue(false);
    const dev = (globalThis as { __DEV__?: boolean }).__DEV__;
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    try {
      await render(<PantallaPlan />);
      expect(screen.getByText('El cobro de Pro todavía no está disponible en esta versión.')).toBeTruthy();
      expect(screen.queryByTestId('elegir-pro-mensual')).toBeNull();
      expect(screen.queryByText('Restaurar compras')).toBeNull();
    } finally {
      (globalThis as { __DEV__?: boolean }).__DEV__ = dev;
    }
  });
});
