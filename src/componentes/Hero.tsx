import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { degradeHero, MEDIDAS, RADIO, useTema } from '@/tema/useTema';

/** Verdadero dentro de un bloque destacado: textos y botones cambian a sus versiones claras. */
const ContextoHero = createContext(false);

export const useEnHero = () => useContext(ContextoHero);

/**
 * Bloque destacado (como máximo uno por pantalla, D-32 y D-41): degradé diagonal verde de tres paradas, radio
 * 16 y la única sombra grande de la app. Lo usan el resumen de Hoy y el nivel en Aprender. Los textos de
 * adentro usan sobreHero, que cumple contraste AA sobre todo el degradé.
 */
export function Hero({ children, style, testID }: { children?: ReactNode; style?: ViewStyle; testID?: string }) {
  const { c } = useTema();
  return (
    <ContextoHero.Provider value>
      <View
        testID={testID}
        style={[estilos.hero, { backgroundColor: c.heroMedio, backgroundImage: degradeHero(c), boxShadow: c.sombraHero }, style]}>
        {children}
      </View>
    </ContextoHero.Provider>
  );
}

const estilos = StyleSheet.create({
  hero: { borderRadius: RADIO.grande, padding: MEDIDAS.rellenoTarjeta, marginBottom: MEDIDAS.separacion },
});
