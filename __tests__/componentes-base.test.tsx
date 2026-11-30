/**
 * Componentes base del rediseño (D-41): botones, chips, opción seleccionable, barra segmentada y la píldora
 * para volver. Se verifica lo que no depende del ojo: estados accesibles, íconos que acompañan al color y
 * la respuesta al tocar.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, StyleSheet } from 'react-native';

import { Boton, Chip, Opcion, PildoraVolver } from '@/componentes/controles';
import { BarraSegmentada } from '@/componentes/graficos';
import { Metricas, PildoraEstado } from '@/componentes/Hero';
import { Presionable } from '@/componentes/Presionable';
import { Texto } from '@/componentes/Texto';
import '@/i18n';
import { ESCALA_TOQUE, OPACIDAD } from '@/tema/movimiento';
import { MEDIDAS } from '@/tema/useTema';

const estilo = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style) as Record<string, unknown>;
/** Cuántas veces aparece un símbolo (nombre de SF Symbols, iOS en Jest) en lo que se dibujó. */
const simbolos = (nombre: string) => JSON.stringify(screen.toJSON()).split(`"${nombre}"`).length - 1;

describe('botones (D-41)', () => {
  it('el principal mide 52 px, tiene sombra y puede llevar flecha', async () => {
    const onPress = jest.fn();
    await render(<Boton texto="Empezar el examen" onPress={onPress} flecha testID="b" />);
    expect(estilo('b').minHeight).toBe(MEDIDAS.botonPrincipal);
    expect(estilo('b').boxShadow).toBeTruthy();
    await fireEvent.press(screen.getByText('Empezar el examen'));
    expect(onPress).toHaveBeenCalled();
  });

  it('el secundario va sobre el tono del chip suave, sin borde', async () => {
    await render(<Boton texto="Ver planes" variante="secundario" onPress={() => {}} testID="b" />);
    expect(estilo('b').borderWidth ?? 0).toBe(0);
    expect(estilo('b').minHeight).toBe(MEDIDAS.toque);
  });

  it('deshabilitado no responde y queda a media opacidad', async () => {
    const onPress = jest.fn();
    await render(<Boton texto="Confirmar y seguir" onPress={onPress} disabled testID="b" />);
    await fireEvent.press(screen.getByTestId('b'));
    expect(onPress).not.toHaveBeenCalled();
    expect(estilo('b').opacity).toBe(OPACIDAD.deshabilitado);
    expect(screen.getByTestId('b').props.accessibilityState).toMatchObject({ disabled: true });
  });
});

describe('chips y opciones', () => {
  it('el chip activo lleva un tilde además del color', async () => {
    await render(<Chip texto="Nutrición" activo onPress={() => {}} testID="c" />);
    expect(screen.getByTestId('c').props.accessibilityState).toMatchObject({ selected: true });
    expect(simbolos('checkmark')).toBeGreaterThan(0);
  });

  it('la opción elegida muestra la etiqueta y lo anuncia', async () => {
    await render(<Opcion texto="Arena" seleccionada etiquetaSeleccionada="Seleccionada" onPress={() => {}} testID="o" />);
    expect(screen.getByText('Seleccionada')).toBeTruthy();
    expect(screen.getByTestId('o').props.accessibilityState).toMatchObject({ selected: true });
  });

  it('sin elegir no muestra la etiqueta', async () => {
    await render(<Opcion texto="Arena" etiquetaSeleccionada="Seleccionada" onPress={() => {}} />);
    expect(screen.queryByText('Seleccionada')).toBeNull();
  });

  it('después de responder, la correcta y la incorrecta llevan su ícono (relleno)', async () => {
    await render(<Opcion texto="Bien" resultado="correcta" onPress={() => {}} />);
    expect(simbolos('checkmark.circle.fill')).toBe(1);
    await render(<Opcion texto="Mal" resultado="incorrecta" onPress={() => {}} />);
    expect(simbolos('exclamationmark.triangle.fill')).toBe(1);
  });

  it('la píldora para volver usa el texto del prototipo', async () => {
    const onPress = jest.fn();
    await render(<PildoraVolver texto="← Exámenes" onPress={onPress} />);
    await fireEvent.press(screen.getByText('← Exámenes'));
    expect(onPress).toHaveBeenCalled();
  });
});

describe('progreso y bloque destacado', () => {
  it('la barra segmentada es una barra de progreso con su valor y tildes en los resueltos', async () => {
    await render(<BarraSegmentada total={3} hechos={2} />);
    const barra = screen.getByRole('progressbar');
    expect(barra.props.accessibilityValue).toEqual({ min: 0, max: 3, now: 2 });
    expect(simbolos('checkmark')).toBe(2);
  });

  it('con muchas preguntas no dibuja tildes', async () => {
    await render(<BarraSegmentada total={30} hechos={10} />);
    expect(screen.getByRole('progressbar')).toBeTruthy();
    expect(simbolos('checkmark')).toBe(0);
  });

  it('la píldora de estado y las métricas muestran sus textos', async () => {
    await render(
      <>
        <PildoraEstado texto="Aprobado" icono="tarea" />
        <Metricas
          items={[
            { icono: 'glosario', texto: '3 lecciones' },
            { icono: 'puntos', texto: 'hasta 75 pts' },
          ]}
        />
      </>,
    );
    expect(screen.getByText('Aprobado')).toBeTruthy();
    expect(screen.getByText('3 lecciones')).toBeTruthy();
    expect(screen.getByText('hasta 75 pts')).toBeTruthy();
  });
});

describe('al tocar', () => {
  it('se achica un poco', async () => {
    expect(ESCALA_TOQUE.boton).toBeGreaterThanOrEqual(0.95);
    expect(ESCALA_TOQUE.tarjeta).toBeLessThan(1);
    await render(
      <Presionable testID="p" onPress={() => {}}>
        <Texto>Tocar</Texto>
      </Presionable>,
    );
    await fireEvent(screen.getByTestId('p'), 'pressIn');
    expect(estilo('p').transform).toBeTruthy();
  });

  it('con movimiento reducido no se mueve: se aclara', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await render(
      <Presionable testID="p" onPress={() => {}}>
        <Texto>Tocar</Texto>
      </Presionable>,
    );
    await waitFor(() => expect(estilo('p').transform).toBeUndefined());
    await fireEvent(screen.getByTestId('p'), 'pressIn');
    expect(estilo('p').opacity).toBe(OPACIDAD.tocado);
  });
});
