import { act, fireEvent, render, screen } from '@testing-library/react-native';

import Jardin from '@/app/jardin';
import { garden } from '@/game/garden';
import '@/i18n';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn() }) }));

beforeEach(async () => garden.reset());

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
    expect(screen.queryByText(/pide una de estas dos cosas/)).toBeNull();
  });
});
