import { useState } from 'react';
import { Animated, Easing, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { DURACION_TOQUE, ESCALA_TOQUE, OPACIDAD, useMovimientoReducido } from '@/tema/movimiento';

const PressableAnimado = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Cuánto se achica al tocarlo: un poco más los botones que las tarjetas (D-41). */
  escala?: keyof typeof ESCALA_TOQUE;
  /** Deshabilitado, queda a media opacidad; las opciones de una pregunta tienen sus propios estados y no se atenúan. */
  atenuar?: boolean;
};

/**
 * Base de todo lo que se toca (D-41): al presionar se achica un poco (escala de 0,97 en botones y 0,99 en
 * tarjetas, 150 ms, sin rebote). Con "reducir movimiento" no se mueve: se aclara. Deshabilitado, queda a
 * media opacidad.
 */
export function Presionable({ escala = 'boton', atenuar = true, style, disabled, onPressIn, onPressOut, ...resto }: Props) {
  const reducido = useMovimientoReducido();
  const [valor] = useState(() => new Animated.Value(1));
  const [tocado, setTocado] = useState(false);
  const ir = (a: number) => Animated.timing(valor, { toValue: a, duration: DURACION_TOQUE, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  const opacidad = disabled && atenuar ? OPACIDAD.deshabilitado : reducido && tocado ? OPACIDAD.tocado : 1;
  return (
    <PressableAnimado
      disabled={disabled}
      onPressIn={(e) => {
        setTocado(true);
        if (!reducido) ir(ESCALA_TOQUE[escala]);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setTocado(false);
        if (!reducido) ir(1);
        onPressOut?.(e);
      }}
      style={[style, { opacity: opacidad }, reducido ? null : { transform: [{ scale: valor }] }]}
      {...resto}
    />
  );
}
