import { act, fireEvent, render, screen } from '@testing-library/react-native';

import Jardin from '@/app/jardin';
import { FONDO_NIVEL, PLANTAS } from '@/componentes/arteJardin';
import { TarjetaJardin } from '@/componentes/jardin';
import { garden } from '@/game/garden';
import '@/i18n';

const mockIr = jest.fn();
let mockFoto: string | undefined;
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn(), dismissTo: (x: string) => mockIr(x) }), useLocalSearchParams: () => (mockFoto ? { foto: mockFoto } : {}) }));

const mockFotos: number[] = [];
jest.mock('expo-image', () => ({
  Image: ({ source }: { source: number }) => {
    mockFotos.push(source);
    return null;
  },
}));

beforeEach(async () => {
  mockFoto = undefined;
  await garden.reset();
});

const NBSP = '\u00a0';
const abrir = async () => {
  await render(<Jardin />);
  await act(async () => {});
};
const tocar = (id: string) => fireEvent.press(screen.getByTestId(id));

describe('pantalla del jardín', () => {
  it('toca la parcela, planta, cuida, explica los bloqueos y cosecha desde la escena', async () => {
    await abrir();
    await tocar('parcela-p1');
    expect(screen.getByText('¿Qué plantás en la parcela 1?')).toBeTruthy();
    await tocar('plantar-tomate');
    expect(screen.queryByTestId('panel-jardin')).toBeNull();
    expect(screen.getByTestId('parcela-p1').props.accessibilityLabel).toBe(`Parcela 1. Tomate cherry. Creciendo (0${NBSP}%). Tierra apenas húmeda`);
    await tocar('parcela-p1');
    await tocar('cuidar-water');
    expect(screen.getByText('La tierra ya está húmeda: regar de más ahoga las raíces.')).toBeTruthy();
    await tocar('cerrar-panel');
    const real = Date.now();
    const reloj = jest.spyOn(Date, 'now');
    for (const dias of [1, 3, 4]) {
      reloj.mockReturnValue(real + dias * 86_400_000);
      await act(async () => void garden.tick());
    }
    await tocar('parcela-p1');
    expect(screen.getByTestId('ultima-cosecha')).toBeTruthy();
    expect(screen.getByTestId('parcela-p1').props.accessibilityLabel).toMatch(/^Parcela 1\. \+\d+ Brotes\. Tocá para plantar$/);
    reloj.mockRestore();
  });
  it('muestra el nivel sobre lo que pide el que sigue, y la parcela cercada dice qué falta', async () => {
    await abrir();
    expect(screen.getByText('Nivel 1: Balcón inicial')).toBeTruthy();
    expect(screen.getByText('0 / 200 XP')).toBeTruthy();
    await tocar('parcela-siguiente');
    expect(screen.getByText('Te faltan 90 Brotes.')).toBeTruthy();
    expect(screen.queryByText(/pide una de estas tres cosas/)).toBeNull();
    expect(screen.getByTestId('abrir-parcela').props.accessibilityState).toMatchObject({ disabled: true });
  });
  it('con el paso del tiempo solo se redibuja la parcela que cambió: ni el fondo ni las demás (D-70)', async () => {
    const real = Date.now();
    const reloj = jest.spyOn(Date, 'now');
    garden.plant('p1', 'lechuga');
    for (const dias of [1, 2]) {
      reloj.mockReturnValue(real + dias * 86_400_000);
      garden.tick();
    }
    garden.plant('p2', 'limonero');
    mockFotos.length = 0;
    await abrir();
    expect(mockFotos.filter((x) => Object.values(FONDO_NIVEL).includes(x))).toEqual([FONDO_NIVEL.balcon]);
    expect(mockFotos).toContain(PLANTAS.lechuga.lista);
    mockFotos.length = 0;
    reloj.mockReturnValue(real + 2 * 86_400_000 + 7_200_000);
    await act(async () => void garden.tick());
    // Tierra y planta del limonero: nada más.
    expect(mockFotos).toHaveLength(2);
    reloj.mockRestore();
  });
  it('un lazo une a las compañeras', async () => {
    garden.plant('p1', 'lechuga');
    await abrir();
    expect(screen.queryByTestId('lazo-1')).toBeNull();
    await act(async () => void garden.plant('p2', 'calendula'));
    expect(screen.getByTestId('lazo-1')).toBeTruthy();
  });
  it('desde una foto: se elige el problema, se prueba algo que no alcanza y se resuelve desde el diagnóstico', async () => {
    mockFoto = 'foto-1';
    garden.plant('p1', 'tomate');
    await abrir();
    await tocar('foto-problema-sunscald');
    await tocar('foto-parcela-p1');
    await tocar('foto-aplicar');
    expect(screen.queryByTestId('llevar-foto')).toBeNull();
    for (const x of ['Diagnóstico de la parcela 1: Tomate cherry', 'Exceso de sol']) expect(screen.getAllByText(x).length).toBeGreaterThan(0);
    for (const x of [/^Síntoma: /, /^Por qué: /, /^Cómo resolver: Poné una media sombra/]) expect(screen.getByText(x)).toBeTruthy();
    await tocar('ficha-otras');
    await tocar('probar-drainage');
    expect(screen.getByText(/«Mejorar el drenaje» no baja el sol/)).toBeTruthy();
    await tocar('probar-water');
    expect(screen.getByText(/pero la hoja sigue al sol directo: falta sombra/)).toBeTruthy();
    await tocar('aplicar-solucion');
    expect(screen.getByText(/Resuelto: Exceso de sol/)).toBeTruthy();
    await tocar('cerrar-panel');
    expect(screen.queryByTestId('ficha-problema')).toBeNull();
  });
  it('desde una foto se puede dar solo un impulso', async () => {
    mockFoto = 'foto-2';
    garden.plant('p1', 'lechuga');
    await abrir();
    expect(screen.queryByTestId('foto-problema-blossom_rot')).toBeNull();
    await tocar('foto-impulso');
    await tocar('foto-parcela-p1');
    await tocar('foto-aplicar');
    expect(screen.queryByTestId('llevar-foto')).toBeNull();
    expect(garden.getSnapshot().state.plots[0]).toMatchObject({ problem: null, boostedUntil: expect.any(Number) });
  });
  it('del diagnóstico se va a la bitácora real', async () => {
    garden.plant('p1', 'tomate');
    garden.linkPhoto('foto-3', 'p1', 'pests');
    await abrir();
    await tocar('parcela-p1');
    expect(screen.getByText('¿Te pasa en casa? Anotalo en tu bitácora (+ Sello)')).toBeTruthy();
    await tocar('ficha-bitacora');
    expect(mockIr).toHaveBeenCalledWith('/cultivos');
  });
});

describe('tarjeta en Hoy', () => {
  it('dice el nivel y lo que necesita atención, y abre el jardín', async () => {
    garden.plant('p1', 'tomate');
    garden.linkPhoto('foto-4', 'p1', 'pests');
    const abrirJardin = jest.fn();
    await render(<TarjetaJardin onAbrir={abrirJardin} />);
    await act(async () => {});
    expect(screen.getByText('Con un problema: 1')).toBeTruthy();
    expect(screen.queryByText(/Para cosechar/)).toBeNull();
    await tocar('abrir-jardin');
    expect(abrirJardin).toHaveBeenCalled();
  });
});
