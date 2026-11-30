import type { ReactNode } from 'react';
import { StyleSheet, View, type PressableProps, type ViewStyle } from 'react-native';

import { MEDIDAS, RADIO, superficie, useTema, type TonoSuperficie } from '@/tema/useTema';

import { Presionable } from './Presionable';

type Props = {
  children?: ReactNode;
  style?: ViewStyle;
  /** Tono de la superficie: elevada (por defecto), base o alta (chip suave). */
  tono?: TonoSuperficie;
  /** Tarjeta grande: radio 16. */
  grande?: boolean;
  testID?: string;
};

/**
 * Tarjeta (.card del prototipo), D-41: la profundidad sale del tono más una sombra suave, sin borde; radio 12
 * (16 la grande) y relleno 16.
 */
export function Tarjeta({ children, style, tono = 'elevada', grande = false, testID }: Props) {
  const { c } = useTema();
  return (
    <View testID={testID} style={[estilos.tarjeta, superficie(c, tono), grande ? estilos.grande : null, style]}>
      {children}
    </View>
  );
}

type TarjetaToqueProps = Props & Pick<PressableProps, 'onPress' | 'disabled' | 'accessibilityLabel' | 'accessibilityState' | 'accessibilityHint'>;

/** Tarjeta que se toca (un módulo, un examen, un cultivo): se achica apenas al presionarla. */
export function TarjetaToque({ children, style, tono = 'elevada', grande = false, testID, onPress, disabled, accessibilityLabel, accessibilityState, accessibilityHint }: TarjetaToqueProps) {
  const { c } = useTema();
  return (
    <Presionable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      escala="tarjeta"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      style={[estilos.tarjeta, superficie(c, tono), grande ? estilos.grande : null, style]}>
      {children}
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    borderRadius: RADIO.tarjeta,
    padding: MEDIDAS.rellenoTarjeta,
    marginBottom: MEDIDAS.separacion,
  },
  grande: { borderRadius: RADIO.grande },
});
