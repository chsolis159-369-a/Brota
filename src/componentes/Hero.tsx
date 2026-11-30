import { createContext, Fragment, useContext, type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { TAMANO_ICONO, type NombreIcono } from '@/tema/iconos';
import { degradeHero, ESPACIO, MEDIDAS, RADIO, useTema } from '@/tema/useTema';

import { Icono } from './Icono';
import { Texto } from './Texto';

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

/** Píldora de estado del bloque destacado ("Aprobado", "Disponible"), con ícono para no depender del color. */
export function PildoraEstado({ texto, icono }: { texto: string; icono?: NombreIcono }) {
  const { c } = useTema();
  const enHero = useEnHero();
  return (
    <View style={[estilos.pildora, { backgroundColor: enHero ? c.heroVelo : c.accentSoft }]}>
      {icono ? <Icono nombre={icono} color={enHero ? c.heroAcento : c.accent} tamano={TAMANO_ICONO.chico} relleno /> : null}
      <Texto variante="etiqueta" color="fg">
        {texto}
      </Texto>
    </View>
  );
}

/** Fila de métricas con íconos separadas por puntitos (3 lecciones · hasta 75 pts). Se apila con letra grande. */
export function Metricas({ items }: { items: { icono: NombreIcono; texto: string }[] }) {
  const { c } = useTema();
  const enHero = useEnHero();
  const colorIcono = enHero ? c.heroAcento : c.accent;
  return (
    <View style={estilos.metricas}>
      {items.map((it, i) => (
        <Fragment key={it.texto}>
          {i > 0 ? (
            <Texto variante="secundario" accessibilityElementsHidden importantForAccessibility="no">
              ·
            </Texto>
          ) : null}
          <View style={estilos.metrica}>
            <Icono nombre={it.icono} color={colorIcono} tamano={TAMANO_ICONO.chico} />
            <Texto variante="secundario">{it.texto}</Texto>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  hero: { borderRadius: RADIO.grande, padding: MEDIDAS.rellenoTarjeta, marginBottom: MEDIDAS.separacion },
  pildora: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACIO.xs,
    borderRadius: RADIO.pildora,
    paddingVertical: ESPACIO.xs,
    paddingHorizontal: ESPACIO.md,
    marginBottom: ESPACIO.sm,
  },
  metricas: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: ESPACIO.sm, marginVertical: ESPACIO.sm },
  metrica: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.xs },
});
