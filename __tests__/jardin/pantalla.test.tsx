import { act, fireEvent, render, screen } from '@testing-library/react-native';

import Jardin from '@/app/jardin';
import { garden } from '@/game/garden';
import '@/i18n';

let mockFoto: string | undefined;
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn() }), useLocalSearchParams: () => (mockFoto ? { foto: mockFoto } : {}) }));

beforeEach(async () => {
  mockFoto = undefined;
  await garden.reset();
});

describe('pantalla del jardín', () => {
  it('planta, cuida, explica los bloqueos y cosecha', async () => {
    await render(<Jardin />);
    await act(async () => {});
    expect(screen.getByText('¿Qué plantás en la parcela 1?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('plantar-tomate'));
    expect(screen.getByTestId('parcela-p1').props.accessibilityLabel).toBe('Parcela 1. Tomate cherry. Creciendo, 0 %');
    await fireEvent.press(screen.getByTestId('cuidar-water'));
    expect(screen.getByText('La tierra ya está húmeda: regar de más ahoga las raíces.')).toBeTruthy();
    const real = Date.now();
    const reloj = jest.spyOn(Date, 'now').mockReturnValue(real + 86_400_000);
    await act(async () => void garden.tick());
    reloj.mockReturnValue(real + 3 * 86_400_000);
    await act(async () => void garden.tick());
    reloj.mockReturnValue(real + 4 * 86_400_000);
    await act(async () => void garden.tick());
    await fireEvent.press(screen.getByTestId('cosechar'));
    expect(screen.getByTestId('ultima-cosecha')).toBeTruthy();
    expect(screen.getByText('¿Qué plantás en la parcela 1?')).toBeTruthy();
    reloj.mockRestore();
  });
  it('dice cuánto falta y qué hito pide la parcela que sigue', async () => {
    await render(<Jardin />);
    await act(async () => {});
    expect(screen.getByText('Te faltan 90 Brotes.')).toBeTruthy();
    expect(screen.queryByText(/pide una de estas tres cosas/)).toBeNull();
    expect(screen.getByText('Nivel 1: Balcón inicial')).toBeTruthy();
    expect(screen.getByTestId('nota-companeras')).toBeTruthy();
  });
  it('desde una foto: se elige el problema, se prueba algo que no alcanza y se resuelve desde la ficha', async () => {
    mockFoto = 'foto-1';
    garden.plant('p1', 'tomate');
    await render(<Jardin />);
    await act(async () => {});
    await fireEvent.press(screen.getByTestId('foto-problema-sunscald'));
    await fireEvent.press(screen.getByTestId('foto-aplicar'));
    expect(screen.queryByTestId('llevar-foto')).toBeNull();
    for (const x of ['Qué pasa', 'Por qué ocurre', 'Cómo resolverlo', 'Aplicar en esta parcela', 'Poné una media sombra durante las horas de sol más fuerte.']) expect(screen.getByText(x)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('ficha-otras'));
    await fireEvent.press(screen.getByTestId('probar-drainage'));
    expect(screen.getByText(/«Mejorar el drenaje» no baja el sol/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('probar-water'));
    expect(screen.getByText(/pero la hoja sigue al sol directo: falta sombra/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('aplicar-solucion'));
    expect(screen.getByText(/Resuelto: Exceso de sol/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('cerrar-ficha'));
    expect(screen.queryByTestId('ficha-problema')).toBeNull();
  });
});
